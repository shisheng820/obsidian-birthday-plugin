import { setIcon } from 'obsidian';
import { toGregorian } from 'lunar';
import type { BirthdayEntry } from '../types';
import { getDaysInMonth } from '../utils';

interface MonthCalendarOptions {
  container: HTMLElement;
  entries: BirthdayEntry[];
  year: number;
  month: number; // 1-indexed
  onNavigate: (year: number, month: number) => void;
  onEntryClick: (entry: BirthdayEntry) => void;
}

/**
 * Renders a standard 7×6 month calendar grid with birthday markers.
 * Correctly maps lunar birthdays to Gregorian dates for the displayed year/month.
 */
export function renderMonthCalendar(options: MonthCalendarOptions): void {
  const { container, entries, year, month, onNavigate, onEntryClick } = options;

  const wrapper = container.createDiv({ cls: 'birthday-month-calendar' });

  // --- Header: navigation ---
  const header = wrapper.createDiv({ cls: 'birthday-month-header' });
  const prevBtn = header.createEl('button', { cls: 'birthday-month-nav-btn' });
  setIcon(prevBtn, 'chevron-left');
  prevBtn.addEventListener('click', () => {
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    onNavigate(prevYear, prevMonth);
  });

  const title = header.createEl('span', {
    cls: 'birthday-month-title',
    text: `${year}年${month}月`,
  });

  const nextBtn = header.createEl('button', { cls: 'birthday-month-nav-btn' });
  setIcon(nextBtn, 'chevron-right');
  nextBtn.addEventListener('click', () => {
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    onNavigate(nextYear, nextMonth);
  });

  // --- Day-of-week header ---
  const dowRow = wrapper.createDiv({ cls: 'birthday-month-dow-row' });
  const dowLabels = ['日', '一', '二', '三', '四', '五', '六'];
  for (const d of dowLabels) {
    dowRow.createEl('span', { cls: 'birthday-month-dow', text: d });
  }

  // --- Build birthday map: day → entries for that day ---
  const birthdayMap = new Map<number, BirthdayEntry[]>();

  for (const entry of entries) {
    let targetM: number, targetD: number;

    if (entry.calendarType === 'gregorian') {
      targetM = entry.month;
      targetD = entry.day;
    } else {
      try {
        const result = toGregorian({ year, month: entry.month, day: entry.day });
        targetM = result.date.getUTCMonth() + 1;
        targetD = result.date.getUTCDate();
      } catch {
        continue; // skip invalid lunar dates
      }
    }

    if (targetM === month) {
      const list = birthdayMap.get(targetD) || [];
      list.push(entry);
      birthdayMap.set(targetD, list);
    }
  }

  // --- Calendar grid ---
  const firstDay = new Date(year, month - 1, 1).getDay(); // 0=Sun
  const daysInMonth = getDaysInMonth(year, month);

  const today = new Date();
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth() + 1;
  const todayDay = today.getDate();

  const grid = wrapper.createDiv({ cls: 'birthday-month-grid' });

  // Empty cells before first day
  for (let i = 0; i < firstDay; i++) {
    grid.createDiv({ cls: 'birthday-month-cell empty' });
  }

  // Day cells
  for (let d = 1; d <= daysInMonth; d++) {
    const cell = grid.createDiv({ cls: 'birthday-month-cell' });

    // Today highlight
    const isToday = (year === todayYear && month === todayMonth && d === todayDay);
    if (isToday) {
      cell.addClass('is-today');
    }

    // Day number
    cell.createEl('span', { cls: 'birthday-month-day-num', text: String(d) });

    // Birthday markers
    const dayEntries = birthdayMap.get(d);
    if (dayEntries && dayEntries.length > 0) {
      const maxShow = 3;
      for (let i = 0; i < Math.min(dayEntries.length, maxShow); i++) {
        const entry = dayEntries[i];
        const nameEl = cell.createEl('span', { cls: 'birthday-month-name' });
        if (entry.calendarType !== 'gregorian') {
          nameEl.createEl('span', { cls: 'birthday-month-lunar-icon', text: '🌙' });
        }
        nameEl.append(entry.name);
        nameEl.addEventListener('click', (e) => {
          e.stopPropagation();
          onEntryClick(entry);
        });
      }
      if (dayEntries.length > maxShow) {
        cell.createEl('span', {
          cls: 'birthday-month-more',
          text: `+${dayEntries.length - maxShow}`,
        });
      }
    }
  }
}
