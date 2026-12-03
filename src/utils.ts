import { toGregorian, toLunar } from 'lunar';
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
      // Before Lunar New Year, the current lunar year is still the previous Gregorian year.
      const thisYear = toLunar({
        year: today.getUTCFullYear(), month: today.getUTCMonth() + 1, day: today.getUTCDate(),
      }).lunar.year;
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

/**
 * Chinese zodiac animals. Index: (year - 4) % 12
 */
const ZODIAC_ANIMALS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
const ZODIAC_EMOJIS = ['🐭', '🐮', '🐯', '🐰', '🐲', '🐍', '🐴', '🐑', '🐵', '🐔', '🐶', '🐷'];

/**
 * Get Chinese zodiac animal for a birth year. Returns null if no birthYear.
 */
export function getZodiac(entry: BirthdayEntry): string | null {
  if (!entry.birthYear) return null;
  const idx = ((entry.birthYear - 4) % 12 + 12) % 12;
  return `${ZODIAC_EMOJIS[idx]} 属${ZODIAC_ANIMALS[idx]}`;
}

/**
 * Constellation definitions using standard tropical zodiac date ranges.
 */
const CONSTELLATIONS: { name: string; emoji: string; startM: number; startD: number; endM: number; endD: number }[] = [
  { name: '水瓶', emoji: '♒', startM: 1, startD: 20, endM: 2, endD: 18 },
  { name: '双鱼', emoji: '♓', startM: 2, startD: 19, endM: 3, endD: 20 },
  { name: '白羊', emoji: '♈', startM: 3, startD: 21, endM: 4, endD: 19 },
  { name: '金牛', emoji: '♉', startM: 4, startD: 20, endM: 5, endD: 20 },
  { name: '双子', emoji: '♊', startM: 5, startD: 21, endM: 6, endD: 21 },
  { name: '巨蟹', emoji: '♋', startM: 6, startD: 22, endM: 7, endD: 22 },
  { name: '狮子', emoji: '♌', startM: 7, startD: 23, endM: 8, endD: 22 },
  { name: '处女', emoji: '♍', startM: 8, startD: 23, endM: 9, endD: 22 },
  { name: '天秤', emoji: '♎', startM: 9, startD: 23, endM: 10, endD: 23 },
  { name: '天蝎', emoji: '♏', startM: 10, startD: 24, endM: 11, endD: 22 },
  { name: '射手', emoji: '♐', startM: 11, startD: 23, endM: 12, endD: 21 },
  { name: '摩羯', emoji: '♑', startM: 12, startD: 22, endM: 1, endD: 19 },
];

/**
 * Get constellation (zodiac sign) for a birthday entry.
 * For lunar entries, converts to Gregorian first.
 */
export function getConstellation(entry: BirthdayEntry): string | null {
  let m = entry.month;
  let d = entry.day;

  if (entry.calendarType !== 'gregorian') {
    try {
      const year = entry.birthYear || 2000;
      const result = toGregorian({ year, month: m, day: d });
      m = result.date.getUTCMonth() + 1;
      d = result.date.getUTCDate();
    } catch {
      return null;
    }
  }

  for (const c of CONSTELLATIONS) {
    // Handle 摩羯 (spans year boundary: 12.22 - 1.19)
    if (c.startM === 12 && c.endM === 1) {
      if ((m === 12 && d >= c.startD) || (m === 1 && d <= c.endD)) {
        return `${c.emoji} ${c.name}座`;
      }
    } else {
      if ((m === c.startM && d >= c.startD) || (m === c.endM && d <= c.endD)) {
        return `${c.emoji} ${c.name}座`;
      }
    }
  }

  return null;
}

/** Ages considered milestones. */
const MILESTONE_AGES = new Set([18, 20, 30, 40, 50, 60, 66, 70, 77, 80, 88, 90, 99, 100]);

/**
 * Check if the upcoming birthday is a milestone age.
 * Returns the milestone age number, or null.
 */
export function isMilestoneAge(entry: BirthdayEntry): number | null {
  const age = getAge(entry);
  return age !== null && MILESTONE_AGES.has(age) ? age : null;
}

/**
 * Validate a single birthday entry. Returns array of warning messages (empty = valid).
 */
export function validateEntry(entry: BirthdayEntry): string[] {
  const warnings: string[] = [];

  if (!entry.name || entry.name.trim().length === 0) {
    warnings.push('缺少姓名');
  }
  if (entry.month < 1 || entry.month > 12) {
    warnings.push('月份无效');
  }
  const maxDay = entry.calendarType === 'gregorian' ? 31 : 30;
  if (entry.day < 1 || entry.day > maxDay) {
    warnings.push('日期无效');
  }
  if (entry.birthYear !== undefined && (entry.birthYear < 1900 || entry.birthYear > new Date().getFullYear())) {
    warnings.push('出生年份无效');
  }

  return warnings;
}

/**
 * Check for duplicate entries: same name, month, day, and calendarType.
 * Returns the first matching entry, or null.
 */
export function findDuplicateEntry(entries: BirthdayEntry[], target: BirthdayEntry): BirthdayEntry | null {
  return entries.find((e) =>
    e.id !== target.id &&
    e.name === target.name &&
    e.month === target.month &&
    e.day === target.day &&
    e.calendarType === target.calendarType
  ) || null;
}
