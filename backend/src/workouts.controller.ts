import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from './auth.guard';
import type { AuthenticatedRequest } from './auth.guard';
import { WorkoutsService } from './workouts.service';

@Controller()
@UseGuards(SupabaseAuthGuard)
export class WorkoutsController {
  constructor(private readonly workouts: WorkoutsService) {}

  @Get('exercises')
  listExercises(@Req() request: AuthenticatedRequest, @Query('q') q?: string) {
    return this.workouts.listExercises(request.authSubject, q);
  }

  @Post('exercises')
  createExercise(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.workouts.createExercise(request.authSubject, body);
  }

  @Get('routines')
  listRoutines(@Req() request: AuthenticatedRequest) {
    return this.workouts.listRoutines(request.authSubject);
  }

  @Post('routines')
  createRoutine(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.workouts.createRoutine(request.authSubject, body);
  }

  @Put('routines/:id')
  updateRoutine(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.workouts.updateRoutine(request.authSubject, id, body);
  }

  @Delete('routines/:id')
  deleteRoutine(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.workouts.deleteRoutine(request.authSubject, id);
  }

  @Post('workout-sessions')
  startSession(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.workouts.startSession(request.authSubject, body);
  }

  @Post('workout-sessions/exercises/:id/sets')
  addPerformedSet(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.workouts.addPerformedSet(request.authSubject, id, body);
  }

  @Post('workout-sessions/:id/complete')
  completeSession(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.workouts.completeSession(request.authSubject, id);
  }

  @Get('personal-records')
  listPersonalRecords(@Req() request: AuthenticatedRequest) {
    return this.workouts.listPersonalRecords(request.authSubject);
  }

  @Get('workout-sessions')
  listHistory(@Req() request: AuthenticatedRequest) {
    return this.workouts.listHistory(request.authSubject);
  }

  @Put('workout-sessions/:id/note')
  updateSessionNote(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.workouts.updateSessionNote(request.authSubject, id, body);
  }

  @Put('workout-sessions/exercises/:id/note')
  updateExerciseNote(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.workouts.updateExerciseNote(request.authSubject, id, body);
  }
}
