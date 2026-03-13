export interface TimeSlice {
  dateKey: string;
  durationMs: number;
}

export function getDateKey(input: number | Date): string {
  const date = typeof input === 'number' ? new Date(input) : input;
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function splitDurationByDate(startMs: number, endMs: number): TimeSlice[] {
  if (endMs <= startMs) {
    return [];
  }

  const slices: TimeSlice[] = [];
  let cursor = startMs;

  while (cursor < endMs) {
    const currentDate = new Date(cursor);
    const nextMidnight = new Date(currentDate);
    nextMidnight.setHours(24, 0, 0, 0);

    const sliceEnd = Math.min(endMs, nextMidnight.getTime());

    slices.push({
      dateKey: getDateKey(currentDate),
      durationMs: sliceEnd - cursor
    });

    cursor = sliceEnd;
  }

  return slices;
}

export function formatDuration(ms: number): string {
  if (ms <= 0) {
    return '0 min';
  }

  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  if (hours > 0) {
    return `${hours} h ${`${minutes}`.padStart(2, '0')} min`;
  }

  if (minutes > 0) {
    return `${minutes} min`;
  }

  return `${totalSeconds % 60} s`;
}

export function formatHourMinute(ms: number): string {
  if (ms <= 0) {
    return '0 h 00';
  }

  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${hours} h ${`${minutes}`.padStart(2, '0')}`;
}

export function formatLongDateLabel(dateKey: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  }).format(parseDateKey(dateKey));
}

export function formatShortDateLabel(dateKey: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short'
  }).format(parseDateKey(dateKey));
}

export function getRecentDateKeys(days: number, fromDate: Date = new Date()): string[] {
  const keys: string[] = [];
  const cursor = new Date(fromDate);
  cursor.setHours(0, 0, 0, 0);

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date(cursor);
    date.setDate(cursor.getDate() - offset);
    keys.push(getDateKey(date));
  }

  return keys;
}
