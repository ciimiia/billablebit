import "server-only";
import { cookies } from "next/headers";

const DAY_MS = 86400000;

/** Reads the "tz" cookie set by <TzSync>, which stores the browser's Date#getTimezoneOffset() (minutes, UTC - local). */
export async function getOffsetMinutes(): Promise<number> {
  const raw = (await cookies()).get("tz")?.value;
  const n = raw ? parseInt(raw, 10) : 0;
  return Number.isFinite(n) ? n : 0;
}

function toShifted(date: Date, offsetMin: number): Date {
  return new Date(date.getTime() - offsetMin * 60000);
}

function fromShifted(shiftedMs: number, offsetMin: number): Date {
  return new Date(shiftedMs + offsetMin * 60000);
}

export function startOfDay(date: Date, offsetMin: number): Date {
  const s = toShifted(date, offsetMin);
  const startShifted = Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate());
  return fromShifted(startShifted, offsetMin);
}

/** weekStartsOn: 0 = Sunday, 1 = Monday (default) */
export function startOfWeek(date: Date, offsetMin: number, weekStartsOn = 1): Date {
  const dayStart = startOfDay(date, offsetMin);
  const s = toShifted(dayStart, offsetMin);
  const dow = s.getUTCDay();
  const diff = (dow - weekStartsOn + 7) % 7;
  return new Date(dayStart.getTime() - diff * DAY_MS);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

/** Local calendar date as YYYY-MM-DD */
export function ymd(date: Date, offsetMin: number): string {
  const s = toShifted(date, offsetMin);
  return `${s.getUTCFullYear()}-${pad(s.getUTCMonth() + 1)}-${pad(s.getUTCDate())}`;
}

/** Local wall-clock time as HH:MM */
export function hhmm(date: Date, offsetMin: number): string {
  const s = toShifted(date, offsetMin);
  return `${pad(s.getUTCHours())}:${pad(s.getUTCMinutes())}`;
}

/** Local weekday label, e.g. "Mon" */
export function weekdayLabel(date: Date, offsetMin: number): string {
  const s = toShifted(date, offsetMin);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][s.getUTCDay()];
}

/** Local month/day label, e.g. "Jan 5" */
export function monthDayLabel(date: Date, offsetMin: number): string {
  const s = toShifted(date, offsetMin);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[s.getUTCMonth()]} ${s.getUTCDate()}`;
}

/** Parses a local date (YYYY-MM-DD) + time (HH:MM) into a UTC Date instant */
export function parse(dateStr: string, timeStr: string, offsetMin: number): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [h, min] = timeStr.split(":").map(Number);
  const shiftedMs = Date.UTC(y, m - 1, d, h, min, 0, 0);
  return fromShifted(shiftedMs, offsetMin);
}

/** Duration in hours (decimal) between two instants */
export function dur(start: Date, end: Date): number {
  return (end.getTime() - start.getTime()) / 3600000;
}

/** Formats decimal hours as "Hh Mm" */
export function formatHours(hours: number): string {
  const totalMinutes = Math.round(hours * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}h ${pad(m)}m`;
}
