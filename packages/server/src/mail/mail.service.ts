import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor(config: ConfigService) {
    const port = Number(config.get('SMTP_PORT'));
    const user = config.get<string>('SMTP_USER');
    const password = config.get<string>('SMTP_PASSWORD');

    this.from = config.getOrThrow<string>('SMTP_FROM');
    this.transporter = createTransport({
      host: config.getOrThrow<string>('SMTP_HOST'),
      port,
      secure: port === 465,
      auth: user && password ? { user, pass: password } : undefined,
    });
  }

  async sendVerificationCode(to: string, code: string) {
    await this.transporter.sendMail({
      from: this.from,
      to,
      subject: 'Your AI CV Analyzer verification code',
      text: `Your verification code is ${code}. It expires in 10 minutes. If you did not create an account, you can ignore this email.`,
      html: `
        <p>Your verification code is:</p>
        <p style="font-size: 28px; font-weight: bold; letter-spacing: 6px;">${code}</p>
        <p>It expires in 10 minutes. If you did not create an account, you can ignore this email.</p>
      `,
    });
  }
}
