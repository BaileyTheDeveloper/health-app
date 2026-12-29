import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { SupabaseAuthGuard } from './auth.guard';
import { TrackingController } from './tracking.controller';
import { TrackingService } from './tracking.service';

@Module({
  controllers: [TrackingController],
  providers: [TrackingService, PrismaService, SupabaseAuthGuard],
})
export class TrackingModule {}
