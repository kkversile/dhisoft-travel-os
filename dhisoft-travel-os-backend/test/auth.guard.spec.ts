import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '../src/common/auth';
import { AuthService } from '../src/modules/auth/auth.service';

test('authentication ignores caller-supplied tenant and identity headers', async () => {
  const guard = new AuthGuard(
    { verifyAsync: async () => ({}) } as never,
    { user: { findUnique: async () => null } } as never,
    { getOrThrow: () => 'secret' } as never,
  );
  const request = { method: 'GET', headers: { 'x-tenant-id': 'attacker-tenant', 'x-user-id': 'attacker-user', 'x-permissions': '*' }, cookies: {} };
  await assert.rejects(() => guard.canActivate({ switchToHttp: () => ({ getRequest: () => request }) } as never), UnauthorizedException);
});

test('authentication rejects a revoked session even when the access token is valid', async () => {
  const guard = new AuthGuard(
    { verifyAsync: async () => ({ sub: 'user-1', tid: 'tenant-1', sid: 'session-1', tv: 0, typ: 'access' }) } as never,
    {
      user: { findUnique: async () => ({ id: 'user-1', tenantId: 'tenant-1', status: 'ACTIVE', tokenVersion: 0, role: { name: 'Owner', permissions: ['*'] }, branch: null }) },
      session: { findFirst: async () => null },
    } as never,
    { getOrThrow: () => 'secret' } as never,
  );
  const request = { method: 'GET', headers: {}, cookies: { travel_os_access: 'valid-token' } };
  await assert.rejects(() => guard.canActivate({ switchToHttp: () => ({ getRequest: () => request }) } as never), UnauthorizedException);
});

test('forgot password resolves the user inside the requested tenant only', async () => {
  let requestedTenantSlug = '';
  let requestedTenantId = '';
  let requestedEmail = '';
  let signedPayload: Record<string, string> | undefined;

  const service = new AuthService(
    {
      tenant: {
        findFirst: async ({ where }: { where: { slug: string } }) => {
          requestedTenantSlug = where.slug;
          return { id: 'tenant-2', status: 'ACTIVE' };
        },
      },
      user: {
        findUnique: async ({ where }: { where: { tenantId_email: { tenantId: string; email: string } } }) => {
          requestedTenantId = where.tenantId_email.tenantId;
          requestedEmail = where.tenantId_email.email;
          return { id: 'user-2', tenantId: 'tenant-2', status: 'ACTIVE' };
        },
      },
    } as never,
    {
      signAsync: async (payload: Record<string, string>) => {
        signedPayload = payload;
        return 'reset-token';
      },
    } as never,
    {
      getOrThrow: () => 'reset-secret',
      get: (name: string) => name === 'NODE_ENV' ? 'development' : undefined,
    } as never,
    { record: async () => undefined } as never,
  );

  const result = await service.forgotPassword(' Demo-Travels ', ' OWNER@EXAMPLE.COM ');

  assert.equal(requestedTenantSlug, 'demo-travels');
  assert.equal(requestedTenantId, 'tenant-2');
  assert.equal(requestedEmail, 'owner@example.com');
  assert.deepEqual(signedPayload, {
    sub: 'user-2',
    tid: 'tenant-2',
    typ: 'password-reset',
  });
  assert.equal(result.developmentResetToken, 'reset-token');
});
