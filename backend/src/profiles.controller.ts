import { Body, Controller, Delete, Get, Put, Req, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from './auth.guard';
import type { AuthenticatedRequest } from './auth.guard';
import { ProfilesService } from './profiles.service';

@Controller('profiles')
@UseGuards(SupabaseAuthGuard)
export class ProfilesController {
  constructor(private readonly profiles: ProfilesService) {}

  @Get('me')
  getMe(@Req() request: AuthenticatedRequest) {
    return this.profiles.getOrCreate(request.authSubject);
  }

  @Put('me/preferences')
  updatePreferences(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.profiles.updatePreferences(request.authSubject, body);
  }

  @Put('me/goals')
  upsertGoal(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.profiles.upsertGoal(request.authSubject, body);
  }

  @Delete('me')
  deleteMe(@Req() request: AuthenticatedRequest) {
    return this.profiles.softDelete(request.authSubject);
  }
}
