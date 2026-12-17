const PLACEHOLDER_SECRET_PATTERN = /^(your|change|replace|example|devtrack|secret|password)/i;

const validateJwtSecret = (secret, environment = process.env.NODE_ENV) => {
  if (typeof secret !== 'string' || !secret.trim()) {
    throw new Error('JWT_SECRET environment variable is required.');
  }

  if (environment === 'production') {
    const hasEnoughLength = secret.length >= 32;
    const isPlaceholder = PLACEHOLDER_SECRET_PATTERN.test(secret.trim());
    const hasEnoughCharacterVariety = new Set(secret).size >= 8;

    if (!hasEnoughLength || isPlaceholder || !hasEnoughCharacterVariety) {
      throw new Error(
        'In production, JWT_SECRET must be at least 32 characters and not a placeholder.'
      );
    }
  }

  return secret;
};

module.exports = validateJwtSecret;
