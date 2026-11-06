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
// The fields we read. The password is never included.
const profileSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  dob: true,
  gender: true,
  // Where the picture file lives. Not a URL: a URL expires, this does not.
  profilePicture: { select: { bucketName: true, objectKey: true } },
} as const;

// The exact shape Prisma returns for the select above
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
      // A field that is undefined is simply left unchanged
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

    // Look at the real content of the file, not at its name
    const extension = detectImageExtension(file.buffer);
    if (!extension) {
      throw new BadRequestException(
        'Only JPEG, PNG or WebP images are allowed',
      );
    }

    const bucket = this.storage.profilesBucket;
    // We choose the stored name ourselves, never the user's file name
    const objectKey = `${userId}/${randomUUID()}.${extension}`;

    // The current picture (if any), so we can remove it after the new one is saved
    const { profilePicture: oldPicture } =
      await this.prisma.user.findFirstOrThrow({
        where: { id: userId, deletedAt: null },
        select: {
          profilePicture: {
            select: { id: true, bucketName: true, objectKey: true },
          },
        },
      });

    // 1. Save the file in MinIO
    await this.storage.upload(
      bucket,
      objectKey,
      file.buffer,
      IMAGE_CONTENT_TYPES[extension],
    );

    // 2. Save its row in the database and point the user at it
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
            },
          },
        },
        select: profileSelect,
      });
    } catch (error) {
      // The database failed: remove the file we just uploaded
      await this.storage.delete(bucket, objectKey);
      throw error;
    }

    // 3. Remove the old picture: its file, and mark its row as deleted
    if (oldPicture) {
      await this.storage.delete(oldPicture.bucketName, oldPicture.objectKey);
      await this.prisma.attachment.update({
        where: { id: oldPicture.id },
        data: { deletedAt: new Date() },
      });
    }

    return this.toProfile(user);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findFirstOrThrow({
      where: { id: userId, deletedAt: null },
      select: { password: true },
    });

    // 1. The user must know the current password
    const match = await bcrypt.compare(dto.currentPassword, user.password);
    if (!match) {
      throw new BadRequestException('Current password is incorrect');
    }

    // 2. The new password must be different
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'New password must be different from the current one',
      );
    }

    // 3. Save the new password, hashed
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
