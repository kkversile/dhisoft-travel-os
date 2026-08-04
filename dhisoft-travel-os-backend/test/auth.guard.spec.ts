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
