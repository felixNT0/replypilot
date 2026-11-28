import { Module } from "@nestjs/common";
import { InteractiveController } from "./interactive.controller";
import { InteractiveService } from "./interactive.service";
import { PrismaModule } from "../../common/prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [InteractiveController],
  providers: [InteractiveService],
  exports: [InteractiveService],
})
export class InteractiveModule {}
