/** ISO timestamp -> value for <input type="datetime-local"> in the device's time zone. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** A scheduled post whose time has passed without being published. */
export const isOverdue = (p: { status: string; scheduledAt: string | null }, now: Date = new Date()) =>
  p.status === "scheduled" && !!p.scheduledAt && new Date(p.scheduledAt).getTime() < now.getTime();

/** Arabic error for a new schedule time, or null when it is valid (must be in the future). */
export function rescheduleError(local: string, now: Date = new Date()): string | null {
  const t = new Date(local);
  if (!local || Number.isNaN(t.getTime())) return "حدد موعد النشر.";
  if (t.getTime() <= now.getTime()) return "الموعد الجديد يجب أن يكون في المستقبل.";
  return null;
}

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** Week starts on Saturday (common in Arab newsrooms). */
export const startOfWeek = (d: Date) => addDays(startOfDay(d), -((d.getDay() + 1) % 7));
export const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
