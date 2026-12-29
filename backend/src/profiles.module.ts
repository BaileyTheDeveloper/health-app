import { Module } from '@nestjs/common';
import { SupabaseAuthGuard } from './auth.guard';
import { PrismaService } from './prisma.service';
import { ProfilesController } from './profiles.controller';
import { ProfilesService } from './profiles.service';

@Module({
  controllers: [ProfilesController],
  providers: [ProfilesService, PrismaService, SupabaseAuthGuard],
})
export class ProfilesModule {}
