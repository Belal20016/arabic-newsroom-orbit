const LOCALE = "ar-EG";
export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString(LOCALE, { day: "numeric", month: "long" });
export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString(LOCALE, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" });
export const fmtNum = (n: number) => n.toLocaleString(LOCALE);
