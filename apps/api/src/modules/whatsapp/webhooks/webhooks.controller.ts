import { Controller, Get, Header, Post, Req, Res } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { Request, Response } from "express";
import { WebhooksService } from "./webhooks.service";

@Controller("webhooks/whatsapp")
@SkipThrottle()
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  @Get()
  verifyWebhook(@Req() req: Request, @Res() res: Response) {
    return this.webhooksService.verifyWebhook(req, res);
  }

  @Post()
  @Header("Content-Type", "application/json")
  async handleWebhook(@Req() req: Request, @Res() res: Response) {
    await this.webhooksService.handleWebhook(req, res);
  }
}
