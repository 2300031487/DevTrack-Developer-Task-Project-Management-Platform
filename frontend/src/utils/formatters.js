/**
 * Formats an ISO date string into a readable short date in UTC (e.g. Dec 17, 2026)
 * so date-only UTC midnight values do not shift across timezones.
 */
export const formatDate = (dateValue) => {
  if (!dateValue) return '—';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

/**
 * Formats a date string into YYYY-MM-DD for HTML date inputs.
 */
export const toInputDate = (dateValue) => {
  if (!dateValue) return '';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
};

/**
 * Checks whether a task is overdue by comparing UTC calendar dates (YYYY-MM-DD)
 * so tasks due today never appear overdue in western timezones.
 */
export const isTaskOverdue = (dueDate, status, referenceDate = new Date()) => {
  if (!dueDate || status === 'Completed') return false;
  const due = new Date(dueDate);
  const today = new Date(referenceDate);
  if (Number.isNaN(due.getTime()) || Number.isNaN(today.getTime())) return false;
  const dueUtcKey = due.toISOString().slice(0, 10);
  const todayUtcKey = today.toISOString().slice(0, 10);
  return dueUtcKey < todayUtcKey;
};

/**
 * Returns up to 2 uppercase initials for a user's full name.
 */
export const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'DT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

/**
 * Extracts a clean user-facing error message from an Axios error response.
 */
export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
};
