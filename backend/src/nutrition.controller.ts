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

  @Get('foods/search')
  searchProvider(@Req() request: AuthenticatedRequest, @Query('q') q: string) {
    return this.nutrition.searchProvider(request.authSubject, q);
  }

  @Get('foods/barcode/:barcode')
  lookupBarcode(@Req() request: AuthenticatedRequest, @Param('barcode') barcode: string) {
    return this.nutrition.lookupBarcode(request.authSubject, barcode);
  }

  @Post('foods/import')
  importProviderFood(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.nutrition.importProviderFood(request.authSubject, body);
  }

  @Get('favorites')
  listFavorites(@Req() request: AuthenticatedRequest) {
    return this.nutrition.listFavorites(request.authSubject);
  }

  @Put('favorites/:foodId')
  favoriteFood(@Req() request: AuthenticatedRequest, @Param('foodId') foodId: string) {
    return this.nutrition.favoriteFood(request.authSubject, foodId);
  }

  @Delete('favorites/:foodId')
  unfavoriteFood(@Req() request: AuthenticatedRequest, @Param('foodId') foodId: string) {
    return this.nutrition.unfavoriteFood(request.authSubject, foodId);
  }

  @Get('presets')
  listPresets(@Req() request: AuthenticatedRequest) {
    return this.nutrition.listPresets(request.authSubject);
  }

  @Post('presets')
  createPreset(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.nutrition.createPreset(request.authSubject, body);
  }

  @Delete('presets/:id')
  deletePreset(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.nutrition.deletePreset(request.authSubject, id);
  }

  @Post('presets/:id/log')
  logPreset(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.nutrition.logPreset(request.authSubject, id, body);
  }
}
