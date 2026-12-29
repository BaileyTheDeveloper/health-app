import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { SupabaseAuthGuard } from './auth.guard';
import { WorkoutsController } from './workouts.controller';
import { WorkoutsService } from './workouts.service';

@Module({
  controllers: [WorkoutsController],
  providers: [WorkoutsService, PrismaService, SupabaseAuthGuard],
})
export class WorkoutsModule {}
