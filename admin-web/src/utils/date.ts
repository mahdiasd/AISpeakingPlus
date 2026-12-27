export interface PersianDateTimeParts {
  date: string;
  time: string;
}

const TEHRAN_TIMEZONE = 'Asia/Tehran';

const dateFormatter = new Intl.DateTimeFormat('fa-IR', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: TEHRAN_TIMEZONE,
});

const timeFormatter = new Intl.DateTimeFormat('fa-IR', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: TEHRAN_TIMEZONE,
});

const timeWithSecondsFormatter = new Intl.DateTimeFormat('fa-IR', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
  timeZone: TEHRAN_TIMEZONE,
});

export function formatPersianDateParts(
  value: string | number | Date | null | undefined,
  includeSeconds = false
): PersianDateTimeParts | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;

  return {
    date: dateFormatter.format(parsed),
    time: (includeSeconds ? timeWithSecondsFormatter : timeFormatter).format(parsed),
  };
}

export function formatPersianDate(value: string | number | Date | null | undefined): string {
  const parts = formatPersianDateParts(value);
  return parts ? parts.date : '—';
}

export function formatPersianTime(
  value: string | number | Date | null | undefined,
  includeSeconds = false
): string {
  const parts = formatPersianDateParts(value, includeSeconds);
  return parts ? parts.time : '—';
}

export function formatPersianDateTime(
  value: string | number | Date | null | undefined,
  includeSeconds = false
): string {
  const parts = formatPersianDateParts(value, includeSeconds);
  if (!parts) return '—';
  return `${parts.date} - ${parts.time}`;
}
