const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const validateJwtSecret = require('../utils/validateJwtSecret');

describe('JWT secret validation', () => {
  it('requires a non-empty secret in every environment', () => {
    assert.throws(() => validateJwtSecret('', 'development'), /JWT_SECRET.*required/);
  });

  it('allows existing development secrets', () => {
    assert.equal(validateJwtSecret('dev-secret', 'development'), 'dev-secret');
  });

  it('rejects short and placeholder production secrets', () => {
    assert.throws(() => validateJwtSecret('short-secret', 'production'), /at least 32 characters/);
    assert.throws(
      () => validateJwtSecret('devtrack_' + 'a'.repeat(32), 'production'),
      /not a placeholder/
    );
  });

  it('accepts a sufficiently long, varied production secret', () => {
    const secret = 'aB3dE5gH7jK9mN2pQ4sT6vW8xY0z!@#$';
    assert.equal(validateJwtSecret(secret, 'production'), secret);
  });
});
