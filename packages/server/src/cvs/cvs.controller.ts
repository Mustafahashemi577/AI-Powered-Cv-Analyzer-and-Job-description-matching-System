import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/jwt.strategy';
import type { FileUpload } from '../storage/file-upload';
import { CvsService } from './cvs.service';
import { ListCvsQueryDto } from './dto/list-cvs-query.dto';

type AuthRequest = { user: AuthenticatedUser };

const MAX_CV_SIZE = 5 * 1024 * 1024;

@UseGuards(JwtAuthGuard)
@Controller('cvs')
export class CvsController {
  constructor(private readonly cvsService: CvsService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_CV_SIZE } }),
  )
  upload(
    @Req() req: AuthRequest,
    @UploadedFile() file: FileUpload | undefined,
  ) {
    return this.cvsService.upload(req.user.id, file);
  }

  @Get()
  list(@Req() req: AuthRequest, @Query() query: ListCvsQueryDto) {
    return this.cvsService.list(req.user.id, query);
  }

  @Get(':id/link')
  getLink(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.cvsService.getLink(req.user.id, id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.cvsService.remove(req.user.id, id);
  }
}
