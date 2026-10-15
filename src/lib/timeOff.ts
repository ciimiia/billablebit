const DAY_MS = 86400000;

export function isWeekday(date: Date): boolean {
  const d = date.getUTCDay();
  return d !== 0 && d !== 6;
}

/**
 * Number of allowance days a request consumes: counts weekdays from startDate to endDate
 * inclusive, applying the half-day flags to their respective boundary day. A single-day
 * request only honors startHalfDay (endHalfDay is meaningless when start === end).
 */
export function countRequestDays(
  startDate: Date,
  endDate: Date,
  startHalfDay: boolean,
  endHalfDay: boolean
): number {
  const sameDay = startDate.getTime() === endDate.getTime();
  let total = 0;
  for (let t = startDate.getTime(); t <= endDate.getTime(); t += DAY_MS) {
    if (!isWeekday(new Date(t))) continue;
    if (sameDay) {
      total += startHalfDay ? 0.5 : 1;
    } else if (t === startDate.getTime()) {
      total += startHalfDay ? 0.5 : 1;
    } else if (t === endDate.getTime()) {
      total += endHalfDay ? 0.5 : 1;
    } else {
      total += 1;
    }
  }
  return total;
}
