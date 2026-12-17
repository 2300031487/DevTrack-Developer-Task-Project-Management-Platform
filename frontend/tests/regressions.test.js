import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { shouldClearSessionOnError } from '../src/services/api.js';
import { formatDate, getErrorMessage, isTaskOverdue, toInputDate } from '../src/utils/formatters.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe('Frontend Bug Fix Regression Tests', () => {
  it('Bug 1: shouldClearSessionOnError clears session only on genuine 401 auth errors', () => {
    // 400 from incorrect currentPassword on PUT /auth/me must NOT clear session
    assert.equal(
      shouldClearSessionOnError({
        response: { status: 400, data: { message: 'Current password is incorrect' } },
        config: { url: '/auth/me' },
      }),
      false
    );

    // 401 with INVALID_CURRENT_PASSWORD code must NOT clear session
    assert.equal(
      shouldClearSessionOnError({
        response: { status: 401, data: { code: 'INVALID_CURRENT_PASSWORD' } },
        config: { url: '/auth/me' },
      }),
      false
    );

    // 401 on login/register attempts must NOT trigger logout broadcast
    assert.equal(
      shouldClearSessionOnError({
        response: { status: 401 },
        config: { url: '/auth/login' },
      }),
      false
    );

    // 401 on protected endpoint (expired/invalid JWT) MUST clear session
    assert.equal(
      shouldClearSessionOnError({
        response: { status: 401, data: { message: 'Invalid or expired authentication token.' } },
        config: { url: '/projects' },
      }),
      true
    );

    // 401 on /auth/me without password error code MUST clear session
    assert.equal(
      shouldClearSessionOnError({
        response: { status: 401, data: { message: 'Invalid or expired authentication token.' } },
        config: { url: '/auth/me' },
      }),
      true
    );

    assert.equal(
      shouldClearSessionOnError({
        response: { status: 403, data: { message: 'Access denied' } },
        config: { url: '/projects' },
      }),
      false
    );

    assert.equal(
      shouldClearSessionOnError({
        message: 'Network Error',
        config: { url: '/tasks' },
      }),
      false
    );
  });

  it('Bug 2: frontend isTaskOverdue and formatDate are consistent across UTC and America/New_York', () => {
    const formattersUrl = pathToFileURL(path.resolve(__dirname, '../src/utils/formatters.js')).href;

    const moduleCheck = `
      import assert from 'node:assert/strict';
      import { formatDate, isTaskOverdue } from ${JSON.stringify(formattersUrl)};

      const refMorningNy = new Date('2026-12-17T15:00:00.000Z');
      const refEveningNy = new Date('2026-12-17T03:00:00.000Z');

      assert.equal(formatDate('2026-12-17T00:00:00.000Z'), 'Dec 17, 2026');

      for (const ref of [refMorningNy, refEveningNy]) {
        assert.equal(isTaskOverdue('2026-12-17T00:00:00.000Z', 'Todo', ref), false);
        assert.equal(isTaskOverdue('2026-12-16T00:00:00.000Z', 'Todo', ref), true);
        assert.equal(isTaskOverdue('2026-12-18T00:00:00.000Z', 'Todo', ref), false);
        assert.equal(isTaskOverdue('2026-12-15T00:00:00.000Z', 'Completed', ref), false);
      }
    `;

    for (const tz of ['UTC', 'America/New_York']) {
      execFileSync(process.execPath, ['--input-type=module', '-e', moduleCheck], {
        env: { ...process.env, TZ: tz },
        stdio: 'pipe',
      });
    }

    // Direct call sanity check in current process
    const ref = new Date('2026-12-17T15:00:00.000Z');
    assert.equal(formatDate('2026-12-17T00:00:00.000Z'), 'Dec 17, 2026');
    assert.equal(isTaskOverdue('2026-12-17T00:00:00.000Z', 'Todo', ref), false);
    assert.equal(isTaskOverdue('2026-12-16T00:00:00.000Z', 'Todo', ref), true);
  });

  it('formats API errors and date-only values deterministically', () => {
    assert.equal(
      getErrorMessage(
        { response: { data: { message: 'Project reference is required' } } },
        'Fallback'
      ),
      'Project reference is required'
    );
    assert.equal(getErrorMessage({ message: 'Network Error' }, 'Fallback'), 'Network Error');
    assert.equal(getErrorMessage({}, 'Fallback'), 'Fallback');

    assert.equal(toInputDate('2026-12-17T00:00:00.000Z'), '2026-12-17');
    assert.equal(toInputDate('not-a-date'), '');
  });
});
