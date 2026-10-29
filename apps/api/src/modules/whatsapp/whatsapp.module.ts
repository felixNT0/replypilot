import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { WebhooksController } from './webhooks/webhooks.controller';
import { WebhooksService } from './webhooks/webhooks.service';
import { WhatsAppService } from './whatsapp.service';
import { PrismaModule } from '../../common/prisma/prisma.module';

@Module({
  imports: [HttpModule, PrismaModule],
  controllers: [WebhooksController],
  providers: [WebhooksService, WhatsAppService],
  exports: [WhatsAppService],
})
export class WhatsAppModule {}
