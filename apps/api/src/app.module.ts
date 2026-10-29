import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { ConfigModule } from "./common/config/config.module";
import { LoggerModule } from "./common/logger/logger.module";
import { RawBodyMiddleware } from "./common/middleware/raw-body.middleware";
import { PrismaModule } from "./common/prisma/prisma.module";
import { AiModule } from "./modules/ai/ai.module";
import { AuthModule } from "./modules/auth/auth.module";
import { BusinessesModule } from "./modules/businesses/businesses.module";
import { ContactsModule } from "./modules/contacts/contacts.module";
import { ConversationsModule } from "./modules/conversations/conversations.module";
import { HealthModule } from "./modules/health/health.module";
import { MessagesModule } from "./modules/messages/messages.module";
import { UsersModule } from "./modules/users/users.module";
import { WebsocketsModule } from "./modules/websockets/websockets.module";
import { WhatsAppModule } from "./modules/whatsapp/whatsapp.module";

@Module({
  imports: [
    ConfigModule,
    LoggerModule,
    PrismaModule,
    HealthModule,
    WhatsAppModule,
    AuthModule,
    UsersModule,
    BusinessesModule,
    ContactsModule,
    ConversationsModule,
    MessagesModule,
    AiModule,
    WebsocketsModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RawBodyMiddleware).forRoutes("webhooks/whatsapp");
  }
}
