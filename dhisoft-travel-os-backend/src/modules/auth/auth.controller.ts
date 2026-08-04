import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AuthGuard, CsrfGuard, CurrentAuth, AuthContext } from '../../common/auth';
import { AuthService } from './auth.service';
import { ForgotPasswordDto, LoginDto, ResetPasswordDto } from './auth.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login') login(@Body() dto: LoginDto, @Res({ passthrough: true }) response: Response) { return this.auth.login(dto.tenantSlug, dto.email, dto.password, response); }
  @Post('refresh') refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) { return this.auth.refresh(request.cookies?.travel_os_refresh, response); }
  @Post('forgot-password') forgot(@Body() dto: ForgotPasswordDto) { return this.auth.forgotPassword(dto.tenantSlug, dto.email); }
  @Post('reset-password') reset(@Body() dto: ResetPasswordDto) { return this.auth.resetPassword(dto.token, dto.password); }

  @UseGuards(AuthGuard, CsrfGuard)
  @Post('logout') logout(@CurrentAuth() auth: AuthContext, @Res({ passthrough: true }) response: Response) { return this.auth.logout(auth, response); }

  @UseGuards(AuthGuard, CsrfGuard)
  @Post('logout-all') logoutAll(@CurrentAuth() auth: AuthContext, @Res({ passthrough: true }) response: Response) { return this.auth.logoutAll(auth, response); }

  @UseGuards(AuthGuard)
  @Get('me') meGet(@CurrentAuth() auth: AuthContext) { return this.auth.me(auth); }

  @UseGuards(AuthGuard)
  @Post('me') me(@CurrentAuth() auth: AuthContext) { return this.auth.me(auth); }
}
