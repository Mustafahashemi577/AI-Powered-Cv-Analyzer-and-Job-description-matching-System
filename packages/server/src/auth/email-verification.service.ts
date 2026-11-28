import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';

const CODE_LIFETIME_MS = 10 * 60 * 1000; // a code works for 10 minutes
const RESEND_WAIT_MS = 60 * 1000; // a new code is sent at most once a minute
const MAX_ATTEMPTS = 5; // wrong tries allowed for one code

@Injectable()
export class EmailVerificationService {
  private readonly logger = new Logger(EmailVerificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  // Makes a new code for the user, saves its hash and emails the code.
  // If a code was sent less than a minute ago, nothing is sent: that code is still valid.
  async sendCode(userId: string, email: string) {
    const previous = await this.prisma.emailVerification.findUnique({
      where: { userId },
      select: { sentAt: true },
    });
    if (previous && Date.now() - previous.sentAt.getTime() < RESEND_WAIT_MS) {
      return;
    }

    // randomInt is secure random. padStart keeps the zeros at the front: 42 becomes "000042".
    const code = randomInt(0, 1000000).toString().padStart(6, '0');
    const now = new Date();
    const data = {
      codeHash: await bcrypt.hash(code, 10), // only the hash is saved
      expiresAt: new Date(now.getTime() + CODE_LIFETIME_MS),
      attempts: 0,
      sentAt: now,
    };

    // One row per user: a new code replaces the old one
    await this.prisma.emailVerification.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });

    try {
      await this.mail.sendVerificationCode(email, code);
    } catch (error) {
      // The email did not go out: remove the code, so the user can try again at once
      this.logger.error(
        `Could not send the verification email to user ${userId}`,
        error instanceof Error ? error.stack : String(error),
      );
      await this.prisma.emailVerification.deleteMany({ where: { userId } });
      throw new ServiceUnavailableException(
        'We could not send the email. Please try again in a moment.',
      );
    }
  }

  // Checks the code the user typed. If it is right, the email becomes verified.
  async verify(email: string, code: string) {
    // One message for every kind of failure, so nobody learns more than necessary
    const invalid = new BadRequestException('Invalid or expired code');

    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: {
        id: true,
        verifiedAt: true,
        deletedAt: true,
        emailVerification: true,
      },
    });
    const verification = user?.emailVerification;
    if (!user || user.deletedAt || user.verifiedAt || !verification) {
      throw invalid;
    }
    const currentCode = { userId: user.id, codeHash: verification.codeHash };
    const attempt = await this.prisma.emailVerification.updateMany({
      where: {
        ...currentCode,
        expiresAt: { gt: new Date() },
        attempts: { lt: MAX_ATTEMPTS },
      },
      data: { attempts: { increment: 1 } },
    });
    if (!attempt.count) throw invalid;

    const match = await bcrypt.compare(code, verification.codeHash);
    if (!match) throw invalid;

    // Only one request can consume this code, even if it is resent or submitted twice.
    await this.prisma.$transaction(async (tx) => {
      const consumed = await tx.emailVerification.deleteMany({
        where: { ...currentCode, expiresAt: { gt: new Date() } },
      });
      if (!consumed.count) throw invalid;

      const verified = await tx.user.updateMany({
        where: { id: user.id, verifiedAt: null, deletedAt: null },
        data: { verifiedAt: new Date() },
      });
      if (!verified.count) throw invalid;
    });

    return user.id;
  }

  // Sends a new code to an email that is waiting for verification
  async resend(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { id: true, email: true, verifiedAt: true, deletedAt: true },
    });

    if (user && !user.deletedAt && !user.verifiedAt) {
      await this.sendCode(user.id, user.email);
    }

    // The answer is the same in every case, so nobody can find out which emails are registered
    return {
      message:
        'If this email is waiting for verification, a new code was sent.',
    };
  }
}
