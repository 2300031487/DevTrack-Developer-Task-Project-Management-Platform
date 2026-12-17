const mongoose = require('mongoose');
const ApiError = require('./ApiError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATE_TIME_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

/**
 * Validates that a string is a valid MongoDB ObjectId.
 */
const assertValidObjectId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} format`);
  }
};

/**
 * Parses and strictly validates a calendar date (YYYY-MM-DD or ISO-8601 timestamp).
 * Rejects impossible dates such as 2026-02-30, 2026-04-31, 2026-13-01, or non-leap 2025-02-29.
 */
const parseValidDate = (value, fieldName) => {
  if (value === undefined || value === null) return null;

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new ApiError(400, `${fieldName} must be a valid date`);
    }
    return value;
  }

  if (typeof value !== 'string') {
    throw new ApiError(400, `${fieldName} must be a valid date in YYYY-MM-DD format`);
  }

  const trimmed = value.trim();
  if (!trimmed) return null;

  const dateOnlyMatch = trimmed.match(DATE_ONLY_REGEX);
  const isoMatch = dateOnlyMatch ? null : trimmed.match(ISO_DATE_TIME_REGEX);
  const match = dateOnlyMatch || isoMatch;

  if (!match) {
    throw new ApiError(400, `${fieldName} must be a valid date in YYYY-MM-DD format`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    throw new ApiError(400, `${fieldName} is not a valid calendar date`);
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    throw new ApiError(400, `${fieldName} is not a valid calendar date`);
  }

  if (dateOnlyMatch) {
    return utcDate;
  }

  const parsedIso = new Date(trimmed);
  if (Number.isNaN(parsedIso.getTime())) {
    throw new ApiError(400, `${fieldName} must be a valid date`);
  }

  return parsedIso;
};

/**
 * Returns the UTC calendar date key (YYYY-MM-DD) for a Date or date string.
 */
const getUtcDateKey = (dateValue) => {
  if (!dateValue) return null;
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
};

/**
 * Returns UTC midnight (00:00:00.000Z) for the UTC calendar date of referenceDate.
 */
const getUtcStartOfDay = (referenceDate = new Date()) => {
  const ref = new Date(referenceDate);
  return new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate()));
};

/**
 * Determines whether a task is overdue by comparing UTC calendar dates,
 * avoiding timezone drift on date-only due dates.
 */
const isTaskOverdue = (dueDate, status, referenceDate = new Date()) => {
  if (!dueDate || status === 'Completed') return false;
  const dueKey = getUtcDateKey(dueDate);
  const todayKey = getUtcDateKey(referenceDate);
  if (!dueKey || !todayKey) return false;
  return dueKey < todayKey;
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
  getUtcDateKey,
  getUtcStartOfDay,
  isTaskOverdue,
  isValidEmail,
  escapeRegex,
};
