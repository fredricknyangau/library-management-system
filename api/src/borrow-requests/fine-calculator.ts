export const DEFAULT_FINE_RATE_KES = 50;

const MS_PER_DAY = 86_400_000;

/**
 * Pure fine calculator returning an integer KES amount.
 * Returns 0 when returned on or before dueDate; otherwise charges ratePerDay
 * for each started 24-hour period past dueDate.
 */
export function calculateFine(
  dueDate: Date,
  returnDate: Date,
  ratePerDay: number = DEFAULT_FINE_RATE_KES,
): number {
  if (!Number.isInteger(ratePerDay) || ratePerDay < 0) {
    throw new RangeError('ratePerDay must be a non-negative integer (KES)');
  }

  const overdueMs = returnDate.getTime() - dueDate.getTime();
  if (overdueMs <= 0) {
    return 0;
  }

  const lateDays = Math.ceil(overdueMs / MS_PER_DAY);
  return lateDays * ratePerDay;
}
