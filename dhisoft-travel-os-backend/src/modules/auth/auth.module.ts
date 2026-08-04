import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from '../../prisma.module';
import { AuditModule } from '../audit/audit.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthGuard, CsrfGuard, PermissionGuard } from '../../common/auth';

@Module({
  imports: [ConfigModule, PrismaModule, AuditModule, JwtModule.registerAsync({
    imports: [ConfigModule],
    inject: [ConfigService],
    useFactory: (config: ConfigService) => ({ secret: config.getOrThrow<string>('JWT_ACCESS_SECRET') }),
  })],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard, CsrfGuard, PermissionGuard],
  exports: [AuthService, AuthGuard, CsrfGuard, PermissionGuard, JwtModule],
})
export class AuthModule {}
