import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { Prisma, UserStatus } from '@prisma/client';
import { Response } from 'express';
import * as argon2 from 'argon2';
import { randomBytes, randomUUID } from 'crypto';
import {
  ACCESS_COOKIE,
  AuthContext,
  CSRF_COOKIE,
  REFRESH_COOKIE,
} from '../../common/auth';
import { PrismaService } from '../../prisma.service';
import { AuditService } from '../audit/audit.service';

type UserWithAccess = Prisma.UserGetPayload<{ include: { role: true; branch: true; tenant: true } }>;

@Injectable()
export class AuthService {
  private readonly failedLogins = new Map<string, { count: number; blockedUntil: number }>();

  constructor(
    private readonly db: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
  ) {}

  async login(tenantSlug: string, email: string, password: string, response: Response) {
    const normalizedTenantSlug = tenantSlug.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();
    const loginKey = `${normalizedTenantSlug}:${normalizedEmail}`;
    const now = Date.now();
    const attempt = this.failedLogins.get(loginKey);
    if (attempt && attempt.blockedUntil > now) throw new UnauthorizedException('Too many login attempts');

    const tenant = await this.db.tenant.findFirst({
      where: { slug: normalizedTenantSlug, status: 'ACTIVE' },
    });
    const user = tenant ? await this.db.user.findUnique({
      where: { tenantId_email: { tenantId: tenant.id, email: normalizedEmail } },
      include: { role: true, branch: true, tenant: true },
    }) : null;
    if (!user || !(await argon2.verify(user.passwordHash, password))) {
      const next = { count: (attempt?.count ?? 0) + 1, blockedUntil: 0 };
      if (next.count >= 5) next.blockedUntil = now + 15 * 60 * 1000;
      this.failedLogins.set(loginKey, next);
      throw new UnauthorizedException('Invalid credentials');
    }
    this.failedLogins.delete(loginKey);
    const tokens = await this.issueSession(user);
    this.setCookies(response, tokens.accessToken, tokens.refreshToken);
    await this.audit.record({
      auth: {
        userId: user.id,
        tenantId: user.tenantId,
        branchId: user.branchId ?? undefined,
        role: user.role.name,
        permissions: user.role.permissions,
        sessionId: tokens.sessionId,
      },
      action: 'LOGIN',
      entity: 'User',
      entityId: user.id,
    });
    return { user: this.profile(user) };
  }

  async refresh(refreshToken: string | undefined, response: Response) {
    if (!refreshToken) throw new UnauthorizedException('Refresh session required');
    let payload: { sub: string; tid: string; sid: string; fid: string; tv: number; typ: string };
    try {
      payload = await this.jwt.verifyAsync(refreshToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Refresh session expired or invalid');
    }
    if (payload.typ !== 'refresh' || !payload.sid || !payload.fid) throw new UnauthorizedException('Invalid refresh session');

    const session = await this.db.session.findUnique({ where: { id: payload.sid }, include: { user: { include: { role: true, branch: true, tenant: true } } } });
    if (!session || session.user.tenantId !== payload.tid || session.user.tokenVersion !== payload.tv || session.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh session is invalid');
    }
    if (session.revokedAt) {
      await this.db.session.updateMany({ where: { familyId: session.familyId }, data: { revokedAt: new Date() } });
      throw new UnauthorizedException('Refresh token reuse detected');
    }
    if (!(await argon2.verify(session.refreshTokenHash, refreshToken))) throw new UnauthorizedException('Refresh session is invalid');

    const tokens = await this.rotateSession(session.id, session.familyId, session.user);
    this.setCookies(response, tokens.accessToken, tokens.refreshToken);
    return { user: this.profile(session.user) };
  }

  async logout(auth: AuthContext, response: Response) {
    await this.db.session.updateMany({ where: { id: auth.sessionId, userId: auth.userId }, data: { revokedAt: new Date() } });
    await this.audit.record({ auth, action: 'LOGOUT', entity: 'Session', entityId: auth.sessionId });
    this.clearCookies(response);
    return { success: true };
  }

  async logoutAll(auth: AuthContext, response: Response) {
    await this.db.$transaction([
      this.db.session.updateMany({ where: { userId: auth.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
      this.db.user.update({ where: { id: auth.userId }, data: { tokenVersion: { increment: 1 } } }),
    ]);
    await this.audit.record({ auth, action: 'LOGOUT_ALL', entity: 'User', entityId: auth.userId });
    this.clearCookies(response);
    return { success: true };
  }

  async forgotPassword(tenantSlug: string, email: string) {
    const normalizedTenantSlug = tenantSlug.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();
    const tenant = await this.db.tenant.findFirst({
      where: { slug: normalizedTenantSlug, status: 'ACTIVE' },
    });
    const user = tenant ? await this.db.user.findUnique({
      where: { tenantId_email: { tenantId: tenant.id, email: normalizedEmail } },
    }) : null;
    if (!user || user.status !== UserStatus.ACTIVE) {
      return { message: 'If the account exists, a reset link will be sent.' };
    }
    const token = await this.jwt.signAsync(
      { sub: user.id, tid: user.tenantId, typ: 'password-reset' },
      {
        secret: this.config.getOrThrow<string>('PASSWORD_RESET_SECRET'),
        expiresIn: '1h',
      },
    );
    // A mail adapter can consume this event. It is returned only in local development for testability.
    return { message: 'If the account exists, a reset link will be sent.', ...(this.config.get('NODE_ENV') === 'development' ? { developmentResetToken: token } : {}) };
  }

  async resetPassword(token: string, password: string) {
    let payload: { sub: string; tid: string; typ: string };
    try {
      payload = await this.jwt.verifyAsync(token, { secret: this.config.getOrThrow<string>('PASSWORD_RESET_SECRET') });
    } catch {
      throw new UnauthorizedException('Reset token is invalid or expired');
    }
    if (payload.typ !== 'password-reset' || !payload.sub || !payload.tid) {
      throw new UnauthorizedException('Reset token is invalid');
    }
    const user = await this.db.user.findFirst({
      where: {
        id: payload.sub,
        tenantId: payload.tid,
        status: UserStatus.ACTIVE,
        tenant: { status: 'ACTIVE' },
      },
    });
    if (!user) throw new UnauthorizedException('Reset token is invalid');
    const passwordHash = await argon2.hash(password);
    await this.db.$transaction([
      this.db.user.update({ where: { id: user.id }, data: { passwordHash, tokenVersion: { increment: 1 } } }),
      this.db.session.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } }),
    ]);
    return { success: true };
  }

  me(auth: AuthContext) {
    return this.db.user.findUnique({ where: { id: auth.userId }, include: { role: true, branch: true, tenant: true } }).then((user) => user ? this.profile(user) : null);
  }

  private async issueSession(user: UserWithAccess) {
    return this.createSession(user, randomUUID());
  }

  private async rotateSession(oldId: string, familyId: string, user: UserWithAccess) {
    await this.db.session.update({ where: { id: oldId }, data: { revokedAt: new Date(), lastUsedAt: new Date() } });
    return this.createSession(user, familyId);
  }

  private async createSession(user: UserWithAccess, familyId: string) {
    const sessionId = randomUUID();
    const accessToken = await this.jwt.signAsync({ sub: user.id, tid: user.tenantId, sid: sessionId, tv: user.tokenVersion, typ: 'access' }, { expiresIn: this.expires('ACCESS_TOKEN_TTL', '15m') });
    const refreshToken = await this.jwt.signAsync({ sub: user.id, tid: user.tenantId, sid: sessionId, fid: familyId, tv: user.tokenVersion, typ: 'refresh' }, { secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'), expiresIn: this.expires('REFRESH_TOKEN_TTL', '30d') });
    await this.db.session.create({ data: { id: sessionId, userId: user.id, familyId, refreshTokenHash: await argon2.hash(refreshToken), expiresAt: new Date(Date.now() + this.ttlMilliseconds('REFRESH_TOKEN_TTL', 30 * 24 * 60 * 60 * 1000)) } });
    return { sessionId, accessToken, refreshToken };
  }

  private expires(name: string, fallback: string): JwtSignOptions['expiresIn'] {
    return this.config.get<string>(name, fallback) as JwtSignOptions['expiresIn'];
  }

  private ttlMilliseconds(name: string, fallback: number) {
    const value = this.config.get<string>(name);
    if (!value) return fallback;
    const match = /^(\d+)\s*(s|m|h|d)$/.exec(value);
    if (!match) return fallback;
    const units: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
    return Number(match[1]) * units[match[2]];
  }

  private setCookies(response: Response, accessToken: string, refreshToken: string) {
    const secure = this.config.get('NODE_ENV') === 'production';
    const domain = this.config.get<string>('COOKIE_DOMAIN') || undefined;
    const common = { httpOnly: true, secure, sameSite: 'lax' as const, domain, path: '/' };
    response.cookie(ACCESS_COOKIE, accessToken, { ...common, maxAge: this.ttlMilliseconds('ACCESS_TOKEN_TTL', 900_000) });
    response.cookie(REFRESH_COOKIE, refreshToken, { ...common, maxAge: this.ttlMilliseconds('REFRESH_TOKEN_TTL', 2_592_000_000) });
    response.cookie(CSRF_COOKIE, randomBytes(24).toString('hex'), { httpOnly: false, secure, sameSite: 'lax', domain, path: '/', maxAge: this.ttlMilliseconds('REFRESH_TOKEN_TTL', 2_592_000_000) });
  }

  private clearCookies(response: Response) {
    const domain = this.config.get<string>('COOKIE_DOMAIN') || undefined;
    response.clearCookie(ACCESS_COOKIE, { domain, path: '/' });
    response.clearCookie(REFRESH_COOKIE, { domain, path: '/' });
    response.clearCookie(CSRF_COOKIE, { domain, path: '/' });
  }

  private profile(user: UserWithAccess) {
    return { id: user.id, email: user.email, name: `${user.firstName} ${user.lastName}`.trim(), tenantId: user.tenantId, branchId: user.branchId, role: user.role.name, permissions: user.role.permissions };
  }
}
