import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { createParamDecorator } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

export const ACCESS_COOKIE = 'travel_os_access';
export const REFRESH_COOKIE = 'travel_os_refresh';
export const CSRF_COOKIE = 'travel_os_csrf';
export const REQUIRED_PERMISSIONS = 'required_permissions';

export type AuthContext = {
  userId: string;
  tenantId: string;
  branchId?: string;
  role: string;
  permissions: string[];
  sessionId: string;
};

export type AccessPayload = {
  sub: string;
  tid: string;
  sid: string;
  tv: number;
  typ: 'access';
};

declare module 'express-serve-static-core' {
  interface Request {
    auth?: AuthContext;
  }
}

export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(REQUIRED_PERMISSIONS, permissions);

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly db: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = request.cookies?.[ACCESS_COOKIE] as string | undefined;
    if (!token) throw new UnauthorizedException('Login required');

    let payload: AccessPayload;
    try {
      payload = await this.jwt.verifyAsync<AccessPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Access token expired or invalid');
    }

    if (payload.typ !== 'access' || !payload.sub || !payload.tid || !payload.sid) {
      throw new UnauthorizedException('Invalid access token');
    }

    const user = await this.db.user.findUnique({
      where: { id: payload.sub },
      include: { role: true, branch: true },
    });
    if (!user || user.status !== 'ACTIVE' || user.tenantId !== payload.tid || user.tokenVersion !== payload.tv) {
      throw new UnauthorizedException('Account is not active');
    }

    const session = await this.db.session.findFirst({
      where: {
        id: payload.sid,
        userId: payload.sub,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
    if (!session) throw new UnauthorizedException('Session is no longer active');

    request.auth = {
      userId: user.id,
      tenantId: user.tenantId,
      branchId: user.branchId ?? undefined,
      role: user.role.name,
      permissions: user.role.permissions,
      sessionId: payload.sid,
    };
    return true;
  }
}

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(REQUIRED_PERMISSIONS, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) return true;
    const auth = context.switchToHttp().getRequest<Request>().auth;
    if (!auth) throw new UnauthorizedException('Login required');
    if (auth.permissions.includes('*')) return true;
    if (!required.every((permission) => auth.permissions.includes(permission))) {
      throw new ForbiddenException('Permission denied');
    }
    return true;
  }
}

@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return true;
    const cookie = request.cookies?.[CSRF_COOKIE] as string | undefined;
    const header = request.header('x-csrf-token');
    if (!cookie || !header || cookie !== header) throw new ForbiddenException('CSRF token missing or invalid');
    return true;
  }
}

export const CurrentAuth = createParamDecorator((_data: unknown, context: ExecutionContext): AuthContext => {
  const auth = context.switchToHttp().getRequest<Request>().auth;
  if (!auth) throw new UnauthorizedException('Login required');
  return auth;
});
