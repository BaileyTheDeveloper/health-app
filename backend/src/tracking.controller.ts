import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from './auth.guard';
import type { AuthenticatedRequest } from './auth.guard';
import { TrackingService } from './tracking.service';

@Controller('tracking')
@UseGuards(SupabaseAuthGuard)
export class TrackingController {
  constructor(private readonly tracking: TrackingService) {}

  @Post('body-weight')
  upsertBodyWeight(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.tracking.upsertBodyWeight(request.authSubject, body);
  }

  @Get('body-weight')
  listBodyWeights(@Req() request: AuthenticatedRequest) {
    return this.tracking.listBodyWeights(request.authSubject);
  }

  @Post('water')
  upsertWater(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.tracking.upsertWater(request.authSubject, body);
  }

  @Get('water')
  listWater(@Req() request: AuthenticatedRequest) {
    return this.tracking.listWater(request.authSubject);
  }

  @Get('progress')
  progress(@Req() request: AuthenticatedRequest) {
    return this.tracking.progress(request.authSubject);
  }
}
