import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ProfilesModule } from './profiles.module';
import { NutritionModule } from './nutrition.module';
import { WorkoutsModule } from './workouts.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), ProfilesModule, NutritionModule, WorkoutsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
