import { Module } from '@nestjs/common';
import { NutritionController } from './nutrition.controller';
import { NutritionService } from './nutrition.service';
import { PrismaService } from './prisma.service';
import { SupabaseAuthGuard } from './auth.guard';

@Module({
  controllers: [NutritionController],
  providers: [NutritionService, PrismaService, SupabaseAuthGuard],
})
export class NutritionModule {}
