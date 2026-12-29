import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from './auth.guard';
import type { AuthenticatedRequest } from './auth.guard';
import { NutritionService } from './nutrition.service';

@Controller()
@UseGuards(SupabaseAuthGuard)
export class NutritionController {
  constructor(private readonly nutrition: NutritionService) {}

  @Post('foods')
  createFood(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.nutrition.createFood(request.authSubject, body);
  }

  @Get('foods')
  listFoods(@Req() request: AuthenticatedRequest) {
    return this.nutrition.listFoods(request.authSubject);
  }

  @Post('diary')
  addEntry(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.nutrition.addEntry(request.authSubject, body);
  }

  @Get('diary')
  listEntries(@Req() request: AuthenticatedRequest, @Query('date') date: string) {
    return this.nutrition.listEntries(request.authSubject, date);
  }

  @Put('diary/:id')
  updateEntry(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.nutrition.updateEntry(request.authSubject, id, body);
  }

  @Delete('diary/:id')
  deleteEntry(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.nutrition.deleteEntry(request.authSubject, id);
  }
}
