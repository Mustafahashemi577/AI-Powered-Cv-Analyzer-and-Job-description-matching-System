import { BadRequestException, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import type { Prisma } from '../generated/prisma/client';
import { AttachmentType } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import {
  detectImageExtension,
  IMAGE_CONTENT_TYPES,
  type UploadedImage,
} from './detect-image-type';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

const profileSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  dob: true,
  gender: true,
  profilePicture: { select: { bucketName: true, objectKey: true } },
} as const;

type ProfileRow = Prisma.UserGetPayload<{ select: typeof profileSelect }>;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findFirstOrThrow({
      where: { id: userId, deletedAt: null },
      select: profileSelect,
    });
    return this.toProfile(user);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        gender: dto.gender,
        dob: dto.dob ? new Date(dto.dob) : undefined,
      },
      select: profileSelect,
    });
    return this.toProfile(user);
  }

  async updatePicture(userId: string, file: UploadedImage | undefined) {
    if (!file) {
      throw new BadRequestException('Please choose an image to upload');
    }

    const extension = detectImageExtension(file.buffer);
    if (!extension) {
      throw new BadRequestException(
        'Only JPEG, PNG or WebP images are allowed',
      );
    }

    const bucket = this.storage.profilesBucket;
    const objectKey = `${userId}/${randomUUID()}.${extension}`;

    const { profilePicture: oldPicture } =
      await this.prisma.user.findFirstOrThrow({
        where: { id: userId, deletedAt: null },
        select: {
          profilePicture: {
            select: { id: true, bucketName: true, objectKey: true },
          },
        },
      });

    await this.storage.upload(
      bucket,
      objectKey,
      file.buffer,
      IMAGE_CONTENT_TYPES[extension],
    );

    let user: ProfileRow;
    try {
      user = await this.prisma.user.update({
        where: { id: userId },
        data: {
          profilePicture: {
            create: {
              userId,
              attachmentType: AttachmentType.PROFILE_PICTURE,
              bucketName: bucket,
              objectKey,
              originalName: file.originalname,
              sizeBytes: file.buffer.length,
            },
          },
        },
        select: profileSelect,
      });
    } catch (error) {
      await this.storage.delete(bucket, objectKey);
      throw error;
    }

    if (oldPicture) {
      await this.storage.delete(oldPicture.bucketName, oldPicture.objectKey);
      await this.prisma.attachment.update({
        where: { id: oldPicture.id },
        data: { deletedAt: new Date() },
      });
    }

    return this.toProfile(user);
  }

  // Removes the profile picture. The user goes back to the initials.
  async removePicture(userId: string) {
    const { profilePicture: picture } = await this.prisma.user.findFirstOrThrow(
      {
        where: { id: userId, deletedAt: null },
        select: {
          profilePicture: {
            select: { id: true, bucketName: true, objectKey: true },
          },
        },
      },
    );

    // No picture: there is nothing to remove
    if (!picture) return this.getProfile(userId);

    // One step in the database: unlink the picture from the user
    // and mark its row as deleted
    const [user] = await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { profilePicture: { disconnect: true } },
        select: profileSelect,
      }),
      this.prisma.attachment.update({
        where: { id: picture.id },
        data: { deletedAt: new Date() },
      }),
    ]);

    // Then the file itself is removed from MinIO
    await this.storage.delete(picture.bucketName, picture.objectKey);

    return this.toProfile(user);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findFirstOrThrow({
      where: { id: userId, deletedAt: null },
      select: { password: true },
    });

    const match = await bcrypt.compare(dto.currentPassword, user.password);
    if (!match) {
      throw new BadRequestException('Current password is incorrect');
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'New password must be different from the current one',
      );
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return { message: 'Password updated' };
  }

  private async toProfile(user: ProfileRow) {
    const { profilePicture, ...profile } = user;

    const imageUrl = profilePicture
      ? await this.storage.getSignedUrl(
          profilePicture.bucketName,
          profilePicture.objectKey,
        )
      : null;

    return { ...profile, imageUrl };
  }
}
