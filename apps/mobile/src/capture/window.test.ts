import { describe, expect, it } from 'vitest';
import { formatCaptureWindow, isWithinCaptureWindow, type CaptureWindow } from './window';

const daytime: CaptureWindow = { enabled: true, start: '08:00', end: '20:00', days: [0, 1, 2, 3, 4, 5, 6] };

describe('capture window', () => {
  it('allows times inside the configured window', () => {
    expect(isWithinCaptureWindow(new Date(2026, 9, 24, 8, 0), daytime)).toBe(true);
    expect(isWithinCaptureWindow(new Date(2026, 9, 24, 19, 59), daytime)).toBe(true);
    expect(isWithinCaptureWindow(new Date(2026, 9, 24, 20, 0), daytime)).toBe(false);
  });
  it('supports windows that cross midnight and selected days', () => {
    const night = { ...daytime, start: '22:00', end: '06:00', days: [6] };
    expect(isWithinCaptureWindow(new Date(2026, 9, 24, 23, 0), night)).toBe(true);
    expect(isWithinCaptureWindow(new Date(2026, 9, 25, 5, 0), night)).toBe(true);
    expect(isWithinCaptureWindow(new Date(2026, 9, 25, 12, 0), night)).toBe(false);
  });
  it('can disable the automatic window', () => {
    expect(isWithinCaptureWindow(new Date(2026, 9, 24, 3, 0), { ...daytime, enabled: false })).toBe(true);
  });
  it('formats the user-facing summary', () => {
    expect(formatCaptureWindow(daytime)).toBe('08:00–20:00');
  });
});
