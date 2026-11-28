import { Module } from "@nestjs/common";
import { SegmentationController } from "./segmentation.controller";
import { SegmentationService } from "./segmentation.service";
import { PrismaModule } from "../../common/prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [SegmentationController],
  providers: [SegmentationService],
  exports: [SegmentationService],
})
export class SegmentationModule {}
