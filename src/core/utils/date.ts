const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const SHORT_DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const LOCAL_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Local-date string in YYYY-MM-DD based on the device timezone (never UTC). */
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Parses YYYY-MM-DD into a local Date anchored at 12:00 noon to avoid DST drift. */
export function parseLocalDate(localDate: string): Date {
  if (!LOCAL_DATE_REGEX.test(localDate)) {
    throw new Error(`Invalid local_date format: ${localDate}`);
  }
  const [y, m, d] = localDate.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

/** Adds signed calendar days to a YYYY-MM-DD string. */
export function addDaysToLocalDate(localDate: string, days: number): string {
  const date = parseLocalDate(localDate);
  date.setDate(date.getDate() + days);
  return getLocalDateString(date);
}

/** Signed difference in calendar days (toDate - fromDate). */
export function diffCalendarDays(fromDate: string, toDate: string): number {
  const from = parseLocalDate(fromDate);
  const to = parseLocalDate(toDate);
  const fromUtc = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const toUtc = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((toUtc - fromUtc) / MS_PER_DAY);
}

/**
 * Enforces the PRD 7-day edit window: editable for [today - 7 days .. today].
 * Dates older than 7 days are read-only; future dates only allow scheduling.
 */
export function isWithinEditWindow(
  targetDate: string,
  todayDate: string = getLocalDateString()
): boolean {
  const diff = diffCalendarDays(targetDate, todayDate);
  return diff >= 0 && diff <= 7;
}

export function isFutureLocalDate(
  targetDate: string,
  todayDate: string = getLocalDateString()
): boolean {
  return diffCalendarDays(todayDate, targetDate) > 0;
}

/** Returns Monday..Sunday dates (7 YYYY-MM-DD strings) containing the anchor date. */
export function getMondayToSundayRange(anchorDate: string = getLocalDateString()): {
  start: string;
  end: string;
  dates: string[];
} {
  const anchor = parseLocalDate(anchorDate);
  const day = anchor.getDay();
  const diffToMonday = day === 0 ? 6 : day - 1;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() - diffToMonday);

  const dates: string[] = [];
  for (let i = 0; i < 7; i += 1) {
    const item = new Date(monday);
    item.setDate(monday.getDate() + i);
    dates.push(getLocalDateString(item));
  }
  return {
    start: dates[0],
    end: dates[6],
    dates,
  };
}

/** e.g. "Minggu, 22 November" */
export function formatIndonesianDate(date: Date = new Date()): string {
  return `${DAY_NAMES[date.getDay()]}, ${date.getDate()} ${MONTH_NAMES[date.getMonth()]}`;
}

/** e.g. "Min, 22 Nov" */
export function formatShortIndonesianDate(localDate: string, includeComma = true): string {
  const date = parseLocalDate(localDate);
  const sep = includeComma ? ', ' : ' ';
  return `${SHORT_DAY_NAMES[date.getDay()]}${sep}${date.getDate()} ${SHORT_MONTH_NAMES[date.getMonth()]}`;
}

export function getShortDayName(localDate: string): string {
  return SHORT_DAY_NAMES[parseLocalDate(localDate).getDay()];
}

/** e.g. "16-22 Nov" for the week containing the given date (Senin s.d. Minggu). */
export function formatWeekRange(date: Date = new Date()): string {
  const day = date.getDay();
  const diffToMonday = day === 0 ? 6 : day - 1;
  const monday = new Date(date);
  monday.setDate(date.getDate() - diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const startLabel = `${monday.getDate()}`;
  const endLabel = `${sunday.getDate()} ${SHORT_MONTH_NAMES[sunday.getMonth()]}`;
  return `${startLabel}-${endLabel}`;
}

/** Minutes to compact Indonesian duration, e.g. 430 -> "7j 10m". */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  if (hours <= 0) return `${rest}m`;
  return `${hours}j ${String(rest).padStart(2, '0')}m`;
}

/** Builds Monday-first calendar grid cells (YYYY-MM-DD or null padding). */
export function getMonthCalendarGrid(year: number, monthIndex0: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex0, 1, 12, 0, 0, 0);
  const daysInMonth = new Date(year, monthIndex0 + 1, 0, 12, 0, 0, 0).getDate();
  const leadingBlanks = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;

  const cells: (string | null)[] = Array.from({ length: leadingBlanks }, () => null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(getLocalDateString(new Date(year, monthIndex0, d, 12, 0, 0, 0)));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

export function getMonthTitleIndonesian(year: number, monthIndex0: number): string {
  return `${MONTH_NAMES[monthIndex0]} ${year}`;
}

/** Returns ascending YYYY-MM-DD dates ending on `endDate` (default 7 days). */
export function getRollingDateRange(endDate: string, totalDays = 7): string[] {
  const result: string[] = [];
  for (let offset = -(totalDays - 1); offset <= 0; offset += 1) {
    result.push(addDaysToLocalDate(endDate, offset));
  }
  return result;
}
