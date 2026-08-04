import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppService } from '../src/app.service';

test('backend health service reports healthy', () => {
  assert.equal(new AppService().health().status, 'ok');
});
