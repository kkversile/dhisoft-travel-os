import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '../src/common/auth';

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
