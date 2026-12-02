import { calculateFine, DEFAULT_FINE_RATE_KES } from './fine-calculator.js';

describe('calculateFine', () => {
  const due = new Date('2026-12-10T12:00:00.000Z');

  it('returns 0 for an on-time return', () => {
    expect(calculateFine(due, new Date('2026-12-10T12:00:00.000Z'))).toBe(0);
  });

  it('returns 0 for an early return', () => {
    expect(calculateFine(due, new Date('2026-12-08T09:00:00.000Z'))).toBe(0);
  });

  it('calculates the fine for a late return using the default KES rate', () => {
    const returnedThreeDaysLate = new Date('2026-12-13T12:00:00.000Z');
    expect(calculateFine(due, returnedThreeDaysLate)).toBe(3 * DEFAULT_FINE_RATE_KES);
  });

  it('rounds partial overdue days up to a full day', () => {
    const returnedOneHourLate = new Date('2026-12-10T13:00:00.000Z');
    expect(calculateFine(due, returnedOneHourLate, 100)).toBe(100);
  });

  it('supports custom integer daily rates', () => {
    const returnedTwoDaysLate = new Date('2026-12-12T12:00:00.000Z');
    expect(calculateFine(due, returnedTwoDaysLate, 75)).toBe(150);
  });

  it('rejects negative or non-integer daily rates', () => {
    expect(() => calculateFine(due, new Date('2026-12-11T12:00:00.000Z'), -10)).toThrow(RangeError);
    expect(() => calculateFine(due, new Date('2026-12-11T12:00:00.000Z'), 12.5)).toThrow(RangeError);
  });
});
