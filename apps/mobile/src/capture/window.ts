export type CaptureWindow = { enabled: boolean; start: string; end: string; days: number[] };

function minutes(value: string): number {
  const [hour = 0, minute = 0] = value.split(':').map(Number);
  return hour * 60 + minute;
}

export function isWithinCaptureWindow(date: Date, window: CaptureWindow): boolean {
  if (!window.enabled) return true;
  const now = date.getHours() * 60 + date.getMinutes();
  const start = minutes(window.start);
  const end = minutes(window.end);
  if (start === end) return true;
  if (start < end) return window.days.includes(date.getDay()) && now >= start && now < end;
  const activeDay = now < end ? (date.getDay() + 6) % 7 : date.getDay();
  return window.days.includes(activeDay) && (now >= start || now < end);
}

export function formatCaptureWindow(window: CaptureWindow): string {
  return window.enabled ? `${window.start}–${window.end}` : 'Sem janela automática';
}
