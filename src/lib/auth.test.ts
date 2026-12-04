import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyAdminAccessKey } from './auth';

test('verifyAdminAccessKey allows access when ADMIN_ACCESS_KEY is unset and enforces exact match when set', () => {
  const previous = process.env.ADMIN_ACCESS_KEY;
  try {
    delete process.env.ADMIN_ACCESS_KEY;
    assert.equal(verifyAdminAccessKey(undefined), true);
    assert.equal(verifyAdminAccessKey('anything'), true);

    process.env.ADMIN_ACCESS_KEY = 'secret-admin-key-2026';
    assert.equal(verifyAdminAccessKey(undefined), false);
    assert.equal(verifyAdminAccessKey('wrong-key'), false);
    assert.equal(verifyAdminAccessKey('secret-admin-key-2026'), true);
  } finally {
    if (previous === undefined) delete process.env.ADMIN_ACCESS_KEY;
    else process.env.ADMIN_ACCESS_KEY = previous;
  }
});
