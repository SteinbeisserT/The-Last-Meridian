export const DAY_START_MINUTES = 360; // 06:00
export const DAY_END_MINUTES = 1080; // 18:00
export const TOTAL_DAY_MINUTES = DAY_END_MINUTES - DAY_START_MINUTES; // 720

// 15 minutes real-time = 900 seconds for 720 in-game minutes => 0.8 game minutes / real second
export const DEFAULT_GAME_MINUTES_PER_REAL_SECOND = 0.8;

export function formatGameTime(minutesOfDay: number): string {
  const clamped = Math.max(DAY_START_MINUTES, Math.min(DAY_END_MINUTES, Math.floor(minutesOfDay)));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function getDayProgress(minutesOfDay: number): number {
  const clamped = Math.max(DAY_START_MINUTES, Math.min(DAY_END_MINUTES, minutesOfDay));
  return (clamped - DAY_START_MINUTES) / TOTAL_DAY_MINUTES;
}

export function getDayPhaseLabel(minutesOfDay: number): string {
  if (minutesOfDay < 540) return 'Morgennebel';
  if (minutesOfDay < 720) return 'Vormittag';
  if (minutesOfDay < 870) return 'Hochmittag';
  if (minutesOfDay < 1020) return 'Später Nachmittag';
  return 'Die Letzte Stunde';
}

export function getDreadLevel(minutesOfDay: number): number {
  if (minutesOfDay < 960) return 0; // before 16:00
  return Math.min(1, (minutesOfDay - 960) / 120); // 16:00..18:00 -> 0..1
}
