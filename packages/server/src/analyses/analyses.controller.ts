import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/jwt.strategy';
import { AnalysesService } from './analyses.service';
import { CreateAnalysisDto } from './dto/create-analysis.dto';

type AuthRequest = { user: AuthenticatedUser };

// Every route here needs a logged-in user
@UseGuards(JwtAuthGuard)
@Controller('analyses')
export class AnalysesController {
  constructor(private readonly analysesService: AnalysesService) {}

  // 202 = accepted: the work continues in the background
  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  create(@Req() req: AuthRequest, @Body() dto: CreateAnalysisDto) {
    return this.analysesService.create(req.user.id, dto);
  }

  @Get(':id')
  getOne(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.analysesService.getOne(req.user.id, id);
  }
}
