import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { PrismaModule } from '../../common/prisma/prisma.module';
import { RoutingModule } from '../routing/routing.module';
import { WebhooksController } from './webhooks/webhooks.controller';
import { WebhooksService } from './webhooks/webhooks.service';
import { WhatsAppService } from './whatsapp.service';

@Module({
  imports: [HttpModule, PrismaModule, RoutingModule],
  controllers: [WebhooksController],
  providers: [WebhooksService, WhatsAppService],
  exports: [WhatsAppService],
})
export class WhatsAppModule {}
