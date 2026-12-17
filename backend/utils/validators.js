const mongoose = require('mongoose');
const ApiError = require('./ApiError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates that a string is a valid MongoDB ObjectId.
 */
const assertValidObjectId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} format`);
  }
};

/**
 * Parses and validates a date input.
 */
const parseValidDate = (value, fieldName) => {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, `${fieldName} must be a valid date`);
  }
  return parsed;
};

/**
 * Validates email format.
 */
const isValidEmail = (email) => typeof email === 'string' && EMAIL_REGEX.test(email.trim());

/**
 * Escapes special RegExp characters for safe MongoDB regex search.
 */
const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = {
  assertValidObjectId,
  parseValidDate,
  isValidEmail,
  escapeRegex,
};
