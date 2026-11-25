import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/jwt.strategy';
import type { UploadedImage } from './detect-image-type';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

type AuthRequest = { user: AuthenticatedUser };

const MAX_PICTURE_SIZE = 2 * 1024 * 1024;

@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  getProfile(@Req() req: AuthRequest) {
    return this.usersService.getProfile(req.user.id);
  }

  @Patch('me')
  updateProfile(@Req() req: AuthRequest, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(req.user.id, dto);
  }

  @Post('me/picture')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_PICTURE_SIZE } }),
  )
  updatePicture(
    @Req() req: AuthRequest,
    @UploadedFile() file: UploadedImage | undefined,
  ) {
    return this.usersService.updatePicture(req.user.id, file);
  }

  // Answers with the updated profile, like the upload does
  @Delete('me/picture')
  removePicture(@Req() req: AuthRequest) {
    return this.usersService.removePicture(req.user.id);
  }

  @Patch('me/password')
  changePassword(@Req() req: AuthRequest, @Body() dto: ChangePasswordDto) {
    return this.usersService.changePassword(req.user.id, dto);
  }
}
