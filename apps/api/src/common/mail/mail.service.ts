import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as nodemailer from "nodemailer";

export interface SendMailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter | null;
  private readonly from: string;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>("SMTP_HOST");
    this.from =
      this.configService.get<string>("MAIL_FROM") ||
      "ReplyPilot <noreply@replypilot.app>";

    if (!host) {
      this.transporter = null;
      this.logger.warn(
        "SMTP_HOST not configured — outgoing emails will be logged only",
      );
      return;
    }

    this.transporter = nodemailer.createTransport({
      host,
      port: Number(this.configService.get<string>("SMTP_PORT") || 587),
      secure: this.configService.get<string>("SMTP_SECURE") === "true",
      auth: this.configService.get<string>("SMTP_USER")
        ? {
            user: this.configService.get<string>("SMTP_USER"),
            pass: this.configService.get<string>("SMTP_PASS"),
          }
        : undefined,
    });
  }

  async sendMail(options: SendMailOptions): Promise<boolean> {
    if (!this.transporter) {
      this.logger.log(
        `[mail:skipped] to=${options.to} subject="${options.subject}"`,
      );
      return false;
    }

    try {
      await this.transporter.sendMail({ from: this.from, ...options });
      this.logger.log(`Email sent to ${options.to}: ${options.subject}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send email to ${options.to}`, error);
      return false;
    }
  }
}
