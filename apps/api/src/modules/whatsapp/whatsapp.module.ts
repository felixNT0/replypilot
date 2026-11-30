import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { PrismaModule } from '../../common/prisma/prisma.module';
import { AiModule } from '../ai/ai.module';
import { AutoRepliesModule } from '../auto-replies/auto-replies.module';
import { RoutingModule } from '../routing/routing.module';
import { WebsocketsModule } from '../websockets/websockets.module';
import { WebhooksController } from './webhooks/webhooks.controller';
import { WebhooksService } from './webhooks/webhooks.service';
import { WhatsAppAccountsController } from './whatsapp-accounts.controller';
import { WhatsAppService } from './whatsapp.service';

@Module({
  imports: [
    HttpModule,
    PrismaModule,
    RoutingModule,
    AiModule,
    AutoRepliesModule,
    WebsocketsModule,
  ],
  controllers: [WebhooksController, WhatsAppAccountsController],
  providers: [WebhooksService, WhatsAppService],
  exports: [WhatsAppService],
})
export class WhatsAppModule {}
