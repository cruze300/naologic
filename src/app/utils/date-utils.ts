export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value + 'T00:00:00');
}

export function toIsoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function addDays(value: Date, days: number): Date {
  const next = new Date(value);
  next.setDate(next.getDate() + days);
  return next;
}

export function addWeeks(value: Date, weeks: number): Date {
  return addDays(value, weeks * 7);
}

export function addMonths(value: Date, months: number): Date {
  const next = new Date(value);
  next.setMonth(next.getMonth() + months);
  return next;
}

export function startOfDay(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

export function startOfMonth(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), 1);
}

export function startOfWeek(value: Date): Date {
  const day = value.getDay(); // 0 = Sun
  const diff = (day === 0 ? -6 : 1) - day;
  return startOfDay(addDays(value, diff));
}

export function daysInMonth(value: Date): number {
  return new Date(value.getFullYear(), value.getMonth() + 1, 0).getDate();
}

export function endOfMonth(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth() + 1, 0);
}

export function diffInDays(start: Date, end: Date): number {
  const startMid = startOfDay(start).getTime();
  const endMid = startOfDay(end).getTime();
  return Math.round((endMid - startMid) / MS_PER_DAY);
}

export function formatMonth(value: Date): string {
  return value.toLocaleString('en-US', { month: 'short', year: 'numeric' });
}

export function formatDay(value: Date): string {
  return value.toLocaleString('en-US', { month: 'short', day: 'numeric' });
}

export function formatWeekRange(start: Date): string {
  const end = addDays(start, 6);
  const startLabel = start.toLocaleString('en-US', { month: 'short', day: 'numeric' });
  const endLabel = end.toLocaleString('en-US', { month: 'short', day: 'numeric' });
  return `${startLabel} - ${endLabel}`;
}
