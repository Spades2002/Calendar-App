export const CALENDAR_YEAR = 2026;
export const TOTAL_DOORS = 31;
export const BIG_DAY = 18; // Graduation day
export const CALENDAR_MONTH_INDEX = 11; // December (0-indexed)

export function detectBrowserTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && tz.trim().length > 0) {
      Intl.DateTimeFormat('en-GB', {timeZone: tz});
      return tz;
    }
  } catch {
    // Fallback below
  }
  return 'UTC';
}

function getWallClockOffsetMs(utcMs: number, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(new Date(utcMs));
  const lookup: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      lookup[part.type] = Number(part.value);
    }
  }

  const hour = lookup.hour === 24 ? 0 : lookup.hour;
  const wallAsUtcMs = Date.UTC(
    lookup.year,
    lookup.month - 1,
    lookup.day,
    hour,
    lookup.minute,
    lookup.second
  );
  return wallAsUtcMs - utcMs;
}

export function getUnlockUtcMs(doorNumber: number, timeZone: string): number {
  let safeTz = timeZone;
  try {
    Intl.DateTimeFormat('en-GB', {timeZone: safeTz});
  } catch {
    safeTz = 'UTC';
  }
  const targetLocalAsUtc = Date.UTC(CALENDAR_YEAR, CALENDAR_MONTH_INDEX, doorNumber, 0, 0, 0);
  const firstOffset = getWallClockOffsetMs(targetLocalAsUtc, safeTz);
  const refined = targetLocalAsUtc - firstOffset;
  const secondOffset = getWallClockOffsetMs(refined, safeTz);
  return targetLocalAsUtc - secondOffset;
}

export function formatCountdown(msRemaining: number): string {
  if (msRemaining <= 0) {
    return 'Opening now';
  }
  const totalSeconds = Math.ceil(msRemaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days >= 1) {
    return `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m`;
  }
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatUnlockDateLabel(doorNumber: number): string {
  return `00:00 on ${doorNumber} December ${CALENDAR_YEAR}`;
}
