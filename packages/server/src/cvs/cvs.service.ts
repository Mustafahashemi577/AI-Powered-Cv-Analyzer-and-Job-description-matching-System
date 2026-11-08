import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Prisma } from '../generated/prisma/client';
import { AttachmentType } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import type { FileUpload } from '../storage/file-upload';
import { StorageService } from '../storage/storage.service';
import { CV_CONTENT_TYPES, detectCvFileType, extractCvText } from './cv-text';
import { ListCvsQueryDto } from './dto/list-cvs-query.dto';

const MIN_TEXT_LENGTH = 50;

const cvSelect = {
  id: true,
  status: true,
  qualityScore: true,
  createdAt: true,
  attachment: {
    select: { originalName: true, objectKey: true, sizeBytes: true },
  },
} as const;

type CvRow = Prisma.CvGetPayload<{ select: typeof cvSelect }>;

function toCvSummary(cv: CvRow) {
  return {
    id: cv.id,
    fileName: cv.attachment.originalName,
    fileType: cv.attachment.objectKey.endsWith('.pdf') ? 'PDF' : 'DOCX',
    sizeBytes: cv.attachment.sizeBytes,
    status: cv.status,
    qualityScore: cv.qualityScore,
    createdAt: cv.createdAt,
  };
}

@Injectable()
export class CvsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async upload(userId: string, file: FileUpload | undefined) {
    if (!file) {
      throw new BadRequestException('Please choose a PDF or DOCX file');
    }

    const fileType = detectCvFileType(file.buffer);
    if (!fileType) {
      throw new BadRequestException('Only PDF or DOCX files are allowed');
    }

    let text: string;
    try {
      text = await extractCvText(file.buffer, fileType);
    } catch {
      throw new BadRequestException(
        'This file could not be read. Is it a valid PDF or DOCX?',
      );
    }
    if (text.length < MIN_TEXT_LENGTH) {
      throw new BadRequestException(
        'No readable text was found. Scanned or image-only files are not supported yet.',
      );
    }

    const bucket = this.storage.cvsBucket;
    const objectKey = `${userId}/${randomUUID()}.${fileType}`;

    await this.storage.upload(
      bucket,
      objectKey,
      file.buffer,
      CV_CONTENT_TYPES[fileType],
    );

    try {
      const cv = await this.prisma.cv.create({
        data: {
          extractedText: text,
          user: { connect: { id: userId } },
          attachment: {
            create: {
              userId,
              attachmentType: AttachmentType.CV,
              bucketName: bucket,
              objectKey,
              originalName: file.originalname,
              sizeBytes: file.buffer.length,
            },
          },
        },
        select: cvSelect,
      });
      return toCvSummary(cv);
    } catch (error) {
      await this.storage.delete(bucket, objectKey);
      throw error;
    }
  }

  async list(userId: string, query: ListCvsQueryDto) {
    const cvs = await this.prisma.cv.findMany({
      where: {
        userId,
        deletedAt: null,
        attachment: {
          originalName: query.search
            ? { contains: query.search, mode: 'insensitive' }
            : undefined,
          objectKey: query.type
            ? { endsWith: `.${query.type.toLowerCase()}` }
            : undefined,
        },
      },
      orderBy: { createdAt: 'desc' },
      select: cvSelect,
    });

    return cvs.map(toCvSummary);
  }

  async getLink(userId: string, cvId: string) {
    const cv = await this.findOwnedCv(userId, cvId);
    const url = await this.storage.getSignedUrl(
      cv.attachment.bucketName,
      cv.attachment.objectKey,
    );
    return { url };
  }

  async remove(userId: string, cvId: string) {
    const cv = await this.findOwnedCv(userId, cvId);
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.cv.update({
        where: { id: cv.id },
        data: { deletedAt: now, extractedText: '' },
      }),
      this.prisma.attachment.update({
        where: { id: cv.attachmentId },
        data: { deletedAt: now },
      }),
    ]);

    await this.storage.delete(
      cv.attachment.bucketName,
      cv.attachment.objectKey,
    );
  }

  private async findOwnedCv(userId: string, cvId: string) {
    const cv = await this.prisma.cv.findFirst({
      where: { id: cvId, userId, deletedAt: null },
      select: {
        id: true,
        attachmentId: true,
        attachment: { select: { bucketName: true, objectKey: true } },
      },
    });

    if (!cv) throw new NotFoundException('CV not found');

    return cv;
  }
}
