import { toGregorian } from 'lunar';
import type { BirthdayEntry } from './types';

/**
 * Calculate how many days until the next occurrence of a birthday.
 * Returns null if the date is invalid (e.g. lunar date doesn't exist in a given year).
 */
export function getDaysUntilNextBirthday(entry: BirthdayEntry): number | null {
  const now = new Date();
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

  let targetDate: Date | null = null;

  if (entry.calendarType === 'gregorian') {
    // Try this year's date
    targetDate = new Date(Date.UTC(today.getUTCFullYear(), entry.month - 1, entry.day));

    // If already passed this year, try next year
    if (targetDate < today) {
      targetDate = new Date(Date.UTC(today.getUTCFullYear() + 1, entry.month - 1, entry.day));
    }
  } else {
    // Lunar calendar: convert this year's lunar date to solar
    try {
      const thisYear = today.getFullYear();
      const result = toGregorian({ year: thisYear, month: entry.month, day: entry.day });
      // result.date is UTC, so use getUTCFullYear/getUTCMonth/getUTCDate
      targetDate = new Date(
        Date.UTC(result.date.getUTCFullYear(), result.date.getUTCMonth(), result.date.getUTCDate())
      );

      // If already passed this year, try next year
      if (targetDate < today) {
        const nextResult = toGregorian({ year: thisYear + 1, month: entry.month, day: entry.day });
        targetDate = new Date(
          Date.UTC(nextResult.date.getUTCFullYear(), nextResult.date.getUTCMonth(), nextResult.date.getUTCDate())
        );
      }
    } catch (e) {
      // Invalid lunar date (e.g., leap month day in a year without leap month)
      return null;
    }
  }

  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

/**
 * Format a lunar month day with Chinese numerals
 */
export function formatLunarDate(month: number, day: number): string {
  const lunarMonths = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
  const lunarDays = [
    '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
  ];

  if (month < 1 || month > 12) return `农历${month}月${day}日`;
  if (day < 1 || day > 30) return `农历${lunarMonths[month - 1]}月${day}日`;

  return `农历${lunarMonths[month - 1]}月${lunarDays[day - 1]}`;
}

/**
 * Format a gregorian date
 */
export function formatGregorianDate(month: number, day: number): string {
  return `${month}月${day}日`;
}

/**
 * Format birthday display based on calendar type
 */
export function formatBirthdayDate(entry: BirthdayEntry): string {
  if (entry.calendarType === 'lunar') {
    return formatLunarDate(entry.month, entry.day);
  }
  return formatGregorianDate(entry.month, entry.day);
}

/**
 * Calculate current age based on birth year.
 */
export function getAge(entry: BirthdayEntry): number | null {
  if (!entry.birthYear) return null;
  const now = new Date();
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

  let age = now.getFullYear() - entry.birthYear;

  if (entry.calendarType === 'gregorian') {
    // Check if this year's birthday has passed
    const thisYearBirthday = new Date(Date.UTC(now.getFullYear(), entry.month - 1, entry.day));
    if (thisYearBirthday > today) {
      age--;
    }
  } else {
    // For lunar, check if lunar birthday this year has passed
    try {
      const result = toGregorian({ year: now.getFullYear(), month: entry.month, day: entry.day });
      const thisYearBirthday = new Date(
        Date.UTC(result.date.getUTCFullYear(), result.date.getUTCMonth(), result.date.getUTCDate())
      );
      if (thisYearBirthday > today) {
        age--;
      }
    } catch (e) {
      // If conversion fails, just use year diff
    }
  }

  return age;
}

/**
 * Generate a simple unique ID
 */
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}

/**
 * Sort entries by upcoming birthday (closest first)
 */
export function sortByUpcomingBirthday(entries: BirthdayEntry[]): BirthdayEntry[] {
  return [...entries].sort((a, b) => {
    // Pinned entries first
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    // Among pinned, sort by pinOrder descending (higher = first)
    if (a.pinned && b.pinned) {
      const orderA = a.pinOrder ?? 0;
      const orderB = b.pinOrder ?? 0;
      if (orderA !== orderB) return orderB - orderA;
    }
    // Then by upcoming birthday
    const daysA = getDaysUntilNextBirthday(a) ?? 9999;
    const daysB = getDaysUntilNextBirthday(b) ?? 9999;
    return daysA - daysB;
  });
}

/**
 * Get a status label for countdown
 */
export function getCountdownLabel(days: number): string {
  if (days === 0) return '今天生日';
  if (days === 1) return '明天生日';
  if (days <= 7) return `仅剩 ${days} 天`;
  return `还有 ${days} 天`;
}

/**
 * Lunar month names: 正月, 二月, ..., 腊月
 */
export const LUNAR_MONTH_NAMES = [
  '正月', '二月', '三月', '四月', '五月', '六月',
  '七月', '八月', '九月', '十月', '冬月', '腊月',
];

/**
 * Lunar day names: 初一, 初二, ..., 三十
 */
export const LUNAR_DAY_NAMES = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
];

/**
 * Get the Chinese name for a lunar month (1-12).
 */
export function getLunarMonthName(month: number, isLeap?: boolean): string {
  const name = LUNAR_MONTH_NAMES[month - 1] || `${month}月`;
  return isLeap ? `闰${name}` : name;
}

/**
 * Get the Chinese name for a lunar day (1-30).
 */
export function getLunarDayName(day: number): string {
  return LUNAR_DAY_NAMES[day - 1] || `${day}`;
}

/**
 * Weekday names in Chinese.
 */
export const WEEKDAY_NAMES = ['日', '一', '二', '三', '四', '五', '六'];

/**
 * Get Chinese weekday name from a Date.
 */
export function getWeekdayName(date: Date): string {
  return `星期${WEEKDAY_NAMES[date.getDay()]}`;
}

/**
 * Days in a Gregorian month (1-indexed month).
 */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/**
 * Get the day-of-year progress (0-1). Used for progress bar fill.
 */
export function getYearProgress(days: number): number {
  return Math.max(0, Math.min(1, 1 - days / 365));
}
