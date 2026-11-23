import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Prisma } from '../generated/prisma/client';
import { AttachmentType, ProcessingStatus } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import type { FileUpload } from '../storage/file-upload';
import { StorageService } from '../storage/storage.service';
import { CvParsingService } from './cv-parsing.service';
import { CV_CONTENT_TYPES, detectCvFileType, extractCvText } from './cv-text';
import { ListCvsQueryDto } from './dto/list-cvs-query.dto';

// A CV with less text than this is probably a scan or an empty file
const MIN_TEXT_LENGTH = 50;

// What the My CVs page needs for each CV
const cvSelect = {
  id: true,
  status: true,
  qualityScore: true,
  createdAt: true,
  attachment: {
    select: { originalName: true, objectKey: true, sizeBytes: true },
  },
  // How many finished analyses this CV has
  _count: {
    select: { analyses: { where: { status: ProcessingStatus.COMPLETED } } },
  },
} as const;

type CvRow = Prisma.CvGetPayload<{ select: typeof cvSelect }>;

function toCvSummary(cv: CvRow) {
  return {
    id: cv.id,
    fileName: cv.attachment.originalName,
    // Taken from the name WE gave the stored file, not from the user's file name
    fileType: cv.attachment.objectKey.endsWith('.pdf') ? 'PDF' : 'DOCX',
    sizeBytes: cv.attachment.sizeBytes,
    status: cv.status,
    qualityScore: cv.qualityScore,
    analysesCount: cv._count.analyses,
    createdAt: cv.createdAt,
  };
}

@Injectable()
export class CvsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly parsing: CvParsingService,
  ) {}

  async upload(userId: string, file: FileUpload | undefined) {
    if (!file) {
      throw new BadRequestException('Please choose a PDF or DOCX file');
    }

    // 1. Look at the real content of the file, not at its name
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
    let cv: CvRow;
    try {
      cv = await this.prisma.cv.create({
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
    } catch (error) {
      // The database failed: remove the file we just uploaded
      await this.storage.delete(bucket, objectKey);
      throw error;
    }

    // 5. Start reading the CV in the background. We do not wait for it.
    this.parsing.start(cv.id);

    return toCvSummary(cv);
  }

  // Reads the CV again (for example after a failure)
  async reprocess(userId: string, cvId: string) {
    const cv = await this.findOwnedCv(userId, cvId);

    await this.prisma.cv.update({
      where: { id: cv.id },
      data: { status: ProcessingStatus.PROCESSING },
    });
    this.parsing.start(cv.id);
  }

  // The user's CVs, newest first. Optional search by file name and filter by type.
  async list(userId: string, query: ListCvsQueryDto) {
    const cvs = await this.prisma.cv.findMany({
      where: {
        userId,
        deletedAt: null,
        attachment: {
          // A filter that is undefined is simply ignored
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

  // A temporary link (valid 5 minutes) to the CV file.
  // With asDownload, the browser saves it under its original file name.
  async getLink(userId: string, cvId: string, asDownload = false) {
    const cv = await this.findOwnedCv(userId, cvId);
    const url = await this.storage.getSignedUrl(
      cv.attachment.bucketName,
      cv.attachment.objectKey,
      asDownload ? cv.attachment.originalName : undefined,
    );
    return { url };
  }

  async remove(userId: string, cvId: string) {
    const cv = await this.findOwnedCv(userId, cvId);
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.analysis.deleteMany({ where: { cvId: cv.id } }),
      this.prisma.cv.update({
        where: { id: cv.id },
        data: { deletedAt: now, extractedText: '' },
      }),
      this.prisma.cv.update({
        where: { id: cv.id },
        data: {
          deletedAt: now,
          extractedText: '',
          parsedData: Prisma.DbNull, // erase the data read from the CV
        },
      }),
    ]);

    await this.storage.delete(
      cv.attachment.bucketName,
      cv.attachment.objectKey,
    );
  }

  // Finds a CV that belongs to this user. Anything else is "not found".
  private async findOwnedCv(userId: string, cvId: string) {
    const cv = await this.prisma.cv.findFirst({
      where: { id: cvId, userId, deletedAt: null },
      select: {
        id: true,
        attachmentId: true,
        attachment: {
          select: { bucketName: true, objectKey: true, originalName: true },
        },
      },
    });

    if (!cv) throw new NotFoundException('CV not found');

    return cv;
  }
}
