/**
 * Hardcoded public holidays per country.
 *
 * Each entry is a [month, day] tuple (1-indexed).
 * Only fixed-date holidays are listed here; floating holidays
 * (e.g. Easter-based, election days) that change every year are
 * handled by the helper functions below.
 *
 * Countries supported: USA, Netherlands, Colombia
 */

export type Country = "USA" | "Netherlands" | "Colombia";

export const COUNTRIES: Country[] = ["USA", "Netherlands", "Colombia"];

export const LEAVE_TYPES = ["vacation", "sick_leave", "personal_days"] as const;
export type LeaveType = (typeof LEAVE_TYPES)[number];

// ---------------------------------------------------------------------------
// Easter calculation (Anonymous Gregorian algorithm)
// ---------------------------------------------------------------------------
function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = March, 4 = April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function dateKey(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

// ---------------------------------------------------------------------------
// USA holidays
// ---------------------------------------------------------------------------

/** Third Monday of a month */
function nthDayOfWeek(
  year: number,
  month: number,
  dayOfWeek: number,
  n: number
): Date {
  const first = new Date(year, month, 1);
  const firstDay = first.getDay();
  let day = 1 + ((dayOfWeek - firstDay + 7) % 7) + (n - 1) * 7;
  return new Date(year, month, day);
}

/** Last Monday of a month */
function lastMonday(year: number, month: number): Date {
  const lastDay = new Date(year, month + 1, 0);
  const diff = (lastDay.getDay() - 1 + 7) % 7;
  return new Date(year, month, lastDay.getDate() - diff);
}

function usaHolidays(year: number): Date[] {
  return [
    new Date(year, 0, 1), // New Year's Day
    nthDayOfWeek(year, 0, 1, 3), // MLK Day – 3rd Monday Jan
    nthDayOfWeek(year, 1, 1, 3), // Presidents' Day – 3rd Monday Feb
    lastMonday(year, 4), // Memorial Day – last Monday May
    new Date(year, 5, 19), // Juneteenth
    new Date(year, 6, 4), // Independence Day
    nthDayOfWeek(year, 8, 1, 1), // Labor Day – 1st Monday Sep
    nthDayOfWeek(year, 9, 1, 2), // Columbus Day – 2nd Monday Oct
    new Date(year, 10, 11), // Veterans Day
    nthDayOfWeek(year, 10, 4, 4), // Thanksgiving – 4th Thursday Nov
    new Date(year, 11, 25), // Christmas Day
  ];
}

// ---------------------------------------------------------------------------
// Netherlands holidays
// ---------------------------------------------------------------------------
function netherlandsHolidays(year: number): Date[] {
  const easter = easterSunday(year);
  return [
    new Date(year, 0, 1), // New Year's Day
    addDays(easter, -2), // Good Friday
    easter, // Easter Sunday
    addDays(easter, 1), // Easter Monday
    new Date(year, 3, 27), // King's Day (Koningsdag)
    new Date(year, 4, 5), // Liberation Day (Bevrijdingsdag)
    addDays(easter, 39), // Ascension Day
    addDays(easter, 49), // Whit Sunday
    addDays(easter, 50), // Whit Monday
    new Date(year, 11, 25), // Christmas Day
    new Date(year, 11, 26), // Second Christmas Day
  ];
}

// ---------------------------------------------------------------------------
// Colombia holidays
// ---------------------------------------------------------------------------

/**
 * Colombian law moves many holidays to the following Monday
 * (Ley Emiliani – Law 51 of 1983).
 */
function moveToMonday(d: Date): Date {
  const day = d.getDay();
  if (day === 0) return addDays(d, 1);
  if (day === 1) return d;
  return addDays(d, (8 - day) % 7);
}

function colombiaHolidays(year: number): Date[] {
  const easter = easterSunday(year);
  return [
    new Date(year, 0, 1), // New Year's Day
    moveToMonday(new Date(year, 0, 6)), // Epiphany → Monday
    moveToMonday(new Date(year, 2, 19)), // St. Joseph's Day → Monday
    addDays(easter, -3), // Holy Thursday
    addDays(easter, -2), // Good Friday
    new Date(year, 4, 1), // Labour Day
    moveToMonday(addDays(easter, 39)), // Ascension → Monday
    moveToMonday(addDays(easter, 60)), // Corpus Christi → Monday
    moveToMonday(addDays(easter, 68)), // Sacred Heart → Monday
    new Date(year, 6, 20), // Independence Day
    new Date(year, 7, 7), // Battle of Boyaca
    moveToMonday(new Date(year, 7, 15)), // Assumption → Monday
    moveToMonday(new Date(year, 9, 12)), // Columbus Day → Monday
    moveToMonday(new Date(year, 10, 1)), // All Saints' Day → Monday
    moveToMonday(new Date(year, 10, 11)), // Independence of Cartagena → Monday
    new Date(year, 11, 8), // Immaculate Conception
    new Date(year, 11, 25), // Christmas Day
  ];
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Returns a Set of "YYYY-MM-DD" strings for every public holiday
 * in the given country & year.
 */
export function getHolidaysForYear(
  country: Country,
  year: number
): Set<string> {
  let holidays: Date[];
  switch (country) {
    case "USA":
      holidays = usaHolidays(year);
      break;
    case "Netherlands":
      holidays = netherlandsHolidays(year);
      break;
    case "Colombia":
      holidays = colombiaHolidays(year);
      break;
  }
  return new Set(holidays.map(dateKey));
}

/**
 * Returns holiday dates as an array of { date, name } for display purposes.
 */
export function getHolidayList(
  country: Country,
  year: number
): { date: string; name: string }[] {
  const names: Record<Country, string[]> = {
    USA: [
      "New Year's Day",
      "Martin Luther King Jr. Day",
      "Presidents' Day",
      "Memorial Day",
      "Juneteenth",
      "Independence Day",
      "Labor Day",
      "Columbus Day",
      "Veterans Day",
      "Thanksgiving",
      "Christmas Day",
    ],
    Netherlands: [
      "New Year's Day",
      "Good Friday",
      "Easter Sunday",
      "Easter Monday",
      "King's Day",
      "Liberation Day",
      "Ascension Day",
      "Whit Sunday",
      "Whit Monday",
      "Christmas Day",
      "Second Christmas Day",
    ],
    Colombia: [
      "New Year's Day",
      "Epiphany",
      "St. Joseph's Day",
      "Holy Thursday",
      "Good Friday",
      "Labour Day",
      "Ascension Day",
      "Corpus Christi",
      "Sacred Heart",
      "Independence Day",
      "Battle of Boyaca",
      "Assumption of Mary",
      "Columbus Day",
      "All Saints' Day",
      "Independence of Cartagena",
      "Immaculate Conception",
      "Christmas Day",
    ],
  };

  let holidays: Date[];
  switch (country) {
    case "USA":
      holidays = usaHolidays(year);
      break;
    case "Netherlands":
      holidays = netherlandsHolidays(year);
      break;
    case "Colombia":
      holidays = colombiaHolidays(year);
      break;
  }

  return holidays.map((d, i) => ({
    date: dateKey(d),
    name: names[country][i],
  }));
}

/**
 * Check whether a given date string (YYYY-MM-DD) is a business day
 * (not a weekend, not a public holiday for the given country).
 */
export function isBusinessDay(dateStr: string, country: Country): boolean {
  const d = new Date(dateStr + "T00:00:00");
  const day = d.getDay();
  // Weekend check: 0 = Sunday, 6 = Saturday
  if (day === 0 || day === 6) return false;
  const holidays = getHolidaysForYear(country, d.getFullYear());
  return !holidays.has(dateStr);
}

/**
 * Count business days in a date range [startDate, endDate] inclusive.
 * Excludes weekends and country-specific holidays.
 */
export function countBusinessDays(
  startDate: string,
  endDate: string,
  country: Country
): number {
  const start = new Date(startDate + "T00:00:00");
  const end = new Date(endDate + "T00:00:00");
  if (start > end) return 0;

  // Collect holidays for all years in the range
  const startYear = start.getFullYear();
  const endYear = end.getFullYear();
  const allHolidays = new Set<string>();
  for (let y = startYear; y <= endYear; y++) {
    for (const h of getHolidaysForYear(country, y)) {
      allHolidays.add(h);
    }
  }

  let count = 0;
  const current = new Date(start);
  while (current <= end) {
    const day = current.getDay();
    if (day !== 0 && day !== 6) {
      const key = dateKey(current);
      if (!allHolidays.has(key)) {
        count++;
      }
    }
    current.setDate(current.getDate() + 1);
  }
  return count;
}
