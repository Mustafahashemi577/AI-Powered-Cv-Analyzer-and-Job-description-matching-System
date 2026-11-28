import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { SignupDto } from './dto/signup.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { EmailVerificationService } from './email-verification.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly emailVerification: EmailVerificationService,
  ) {}

  async signup(dto: SignupDto) {
    const email = dto.email.toLowerCase();

    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, verifiedAt: true, deletedAt: true },
    });

    // A verified (or deleted) account keeps its email
    if (existing && (existing.verifiedAt || existing.deletedAt)) {
      throw new ConflictException('Email is already registered');
    }

    const data = {
      email,
      password: await bcrypt.hash(dto.password, 10),
      firstName: dto.firstName,
      lastName: dto.lastName,
      dob: dto.dob ? new Date(dto.dob) : null,
      gender: dto.gender ?? null,
    };

    // An account that was never verified proves nothing, so a new signup with the
    // same email replaces it. The code still goes to the owner of the mailbox.
    const user = existing
      ? await this.prisma.user.update({
          where: { id: existing.id },
          data,
          select: { id: true, email: true },
        })
      : await this.prisma.user.create({
          data,
          select: { id: true, email: true },
        });

    await this.emailVerification.sendCode(user.id, user.email);

    return { id: user.id };
  }

  async login(dto: LoginDto) {
    const email = dto.email.toLowerCase();

    const user = await this.prisma.user.findUnique({ where: { email } });

    const invalid = new UnauthorizedException('Invalid email or password');

    if (!user || user.deletedAt) throw invalid;

    const match = await bcrypt.compare(dto.password, user.password);

    if (!match) throw invalid;

    if (!user.verifiedAt) {
      await this.emailVerification.sendCode(user.id, user.email);
      throw new ForbiddenException('Please verify your email first');
    }

    return this.issueToken(user.id);
  }

  async verifyEmail(dto: VerifyEmailDto) {
    const userId = await this.emailVerification.verify(dto.email, dto.code);
    return this.issueToken(userId);
  }

  private async issueToken(userId: string) {
    const token = await this.jwtService.signAsync({ sub: userId });
    return { token };
  }
}
