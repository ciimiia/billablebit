export type WorkingHoursDay = { enabled: boolean; start: string; end: string };
export type WorkingHours = Record<"mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun", WorkingHoursDay>;

export const DAYS: (keyof WorkingHours)[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export const DAY_LABELS: Record<keyof WorkingHours, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

export const DEFAULT_WORKING_HOURS: WorkingHours = {
  mon: { enabled: true, start: "09:00", end: "17:00" },
  tue: { enabled: true, start: "09:00", end: "17:00" },
  wed: { enabled: true, start: "09:00", end: "17:00" },
  thu: { enabled: true, start: "09:00", end: "17:00" },
  fri: { enabled: true, start: "09:00", end: "17:00" },
  sat: { enabled: false, start: "09:00", end: "17:00" },
  sun: { enabled: false, start: "09:00", end: "17:00" },
};

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Normalizes an arbitrary JSON value (e.g. from Prisma) into a well-formed WorkingHours, falling back per-day. */
export function parseWorkingHours(value: unknown): WorkingHours {
  const result: WorkingHours = { ...DEFAULT_WORKING_HOURS };
  if (!value || typeof value !== "object") return result;

  const raw = value as Record<string, unknown>;
  for (const day of DAYS) {
    const dayRaw = raw[day];
    if (!dayRaw || typeof dayRaw !== "object") continue;
    const d = dayRaw as Record<string, unknown>;
    const start = typeof d.start === "string" && TIME_RE.test(d.start) ? d.start : DEFAULT_WORKING_HOURS[day].start;
    const end = typeof d.end === "string" && TIME_RE.test(d.end) ? d.end : DEFAULT_WORKING_HOURS[day].end;
    result[day] = { enabled: Boolean(d.enabled), start, end };
  }
  return result;
}

/** Builds a validated WorkingHours from a profile form submission, field names "wh_<day>_enabled/start/end". */
export function buildWorkingHoursFromFormData(formData: FormData): WorkingHours {
  const result: WorkingHours = { ...DEFAULT_WORKING_HOURS };
  for (const day of DAYS) {
    const enabled = formData.get(`wh_${day}_enabled`) === "true";
    const startRaw = String(formData.get(`wh_${day}_start`) ?? "");
    const endRaw = String(formData.get(`wh_${day}_end`) ?? "");
    const start = TIME_RE.test(startRaw) ? startRaw : DEFAULT_WORKING_HOURS[day].start;
    const end = TIME_RE.test(endRaw) ? endRaw : DEFAULT_WORKING_HOURS[day].end;
    result[day] = { enabled, start, end };
  }
  return result;
}
