import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Prisma } from '../generated/prisma/client';
import { AttachmentType } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import type { FileUpload } from '../storage/file-upload';
import { StorageService } from '../storage/storage.service';
import { CV_CONTENT_TYPES, detectCvFileType, extractCvText } from './cv-text';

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

    // 2. Read the text inside. A file that cannot be read is rejected.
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
    // We choose the stored name ourselves, never the user's file name
    const objectKey = `${userId}/${randomUUID()}.${fileType}`;

    // 3. Save the file in MinIO
    await this.storage.upload(
      bucket,
      objectKey,
      file.buffer,
      CV_CONTENT_TYPES[fileType],
    );

    // 4. Save the file's row and the CV's row together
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
      // The database failed: remove the file we just uploaded
      await this.storage.delete(bucket, objectKey);
      throw error;
    }
  }
}
