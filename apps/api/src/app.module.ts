import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { ScheduleModule } from "@nestjs/schedule";
import { ConfigModule } from "./common/config/config.module";
import { LoggerModule } from "./common/logger/logger.module";
import { MailModule } from "./common/mail/mail.module";
import { RawBodyMiddleware } from "./common/middleware/raw-body.middleware";
import { PrismaModule } from "./common/prisma/prisma.module";
import { StorageModule } from "./common/storage/storage.module";
import { AuditModule } from "./common/audit/audit.module";
import { AiModule } from "./modules/ai/ai.module";
import { AnalyticsModule } from "./modules/analytics/analytics.module";
import { AuthModule } from "./modules/auth/auth.module";
import { AutoRepliesModule } from "./modules/auto-replies/auto-replies.module";
import { BroadcastsModule } from "./modules/broadcasts/broadcasts.module";
import { BusinessesModule } from "./modules/businesses/businesses.module";
import { ContactsModule } from "./modules/contacts/contacts.module";
import { ConversationsModule } from "./modules/conversations/conversations.module";
import { DataRequestsModule } from "./modules/data-requests/data-requests.module";
import { HealthModule } from "./modules/health/health.module";
import { InteractiveModule } from "./modules/interactive/interactive.module";
import { MediaModule } from "./modules/media/media.module";
import { MessagesModule } from "./modules/messages/messages.module";
import { RoutingModule } from "./modules/routing/routing.module";
import { SegmentationModule } from "./modules/segmentation/segmentation.module";
import { TeamModule } from "./modules/team/team.module";
import { TemplatesModule } from "./modules/templates/templates.module";
import { UsersModule } from "./modules/users/users.module";
import { WebsocketsModule } from "./modules/websockets/websockets.module";
import { WhatsAppModule } from "./modules/whatsapp/whatsapp.module";
import { BillingModule } from "./modules/billing/billing.module";

@Module({
  imports: [
    ConfigModule,
    LoggerModule,
    PrismaModule,
    StorageModule,
    AuditModule,
    BillingModule,
    MailModule,
    ScheduleModule.forRoot(),
    HealthModule,
    WhatsAppModule,
    AuthModule,
    UsersModule,
    BusinessesModule,
    ContactsModule,
    ConversationsModule,
    MessagesModule,
    AiModule,
    AnalyticsModule,
    WebsocketsModule,
    TemplatesModule,
    AutoRepliesModule,
    SegmentationModule,
    BroadcastsModule,
    MediaModule,
    InteractiveModule,
    RoutingModule,
    TeamModule,
    DataRequestsModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RawBodyMiddleware).forRoutes("webhooks/whatsapp");
  }
}
