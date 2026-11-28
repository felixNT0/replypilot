import { Module } from "@nestjs/common";
import { AutoRepliesController } from "./auto-replies.controller";
import { AutoRepliesService } from "./auto-replies.service";
import { PrismaModule } from "../../common/prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [AutoRepliesController],
  providers: [AutoRepliesService],
  exports: [AutoRepliesService],
})
export class AutoRepliesModule {}
