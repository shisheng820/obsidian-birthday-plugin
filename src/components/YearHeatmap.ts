import { toGregorian } from 'lunar';
import type { BirthdayEntry } from '../types';
import { getDaysInMonth } from '../utils';

interface YearHeatmapOptions {
  container: HTMLElement;
  entries: BirthdayEntry[];
  year: number;
  onMonthClick: (month: number) => void;
}

/**
 * Renders a 4×3 grid of mini-month calendars with birthday density heatmap.
 */
export function renderYearHeatmap(options: YearHeatmapOptions): void {
  const { container, entries, year, onMonthClick } = options;

  const wrapper = container.createDiv({ cls: 'birthday-year-heatmap' });

  // Title
  wrapper.createEl('h3', { cls: 'birthday-year-title', text: `${year}年` });

  const grid = wrapper.createDiv({ cls: 'birthday-year-grid' });

  // Build a per-month per-day count map: monthCounts[month].get(day) = count
  const monthCounts: Map<number, number>[] = [];
  for (let m = 1; m <= 12; m++) {
    monthCounts[m] = new Map<number, number>();
  }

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
        continue;
      }
    }

    const current = monthCounts[targetM].get(targetD) || 0;
    monthCounts[targetM].set(targetD, current + 1);
  }

  // Render 12 mini-months
  for (let m = 1; m <= 12; m++) {
    const card = grid.createDiv({ cls: 'birthday-year-month-card' });
    card.addEventListener('click', () => onMonthClick(m));

    // Month label
    card.createEl('span', { cls: 'birthday-year-month-label', text: `${m}月` });

    // Mini calendar grid
    const miniGrid = card.createDiv({ cls: 'birthday-year-mini-grid' });
    const daysInMonth = getDaysInMonth(year, m);
    const firstDay = new Date(year, m - 1, 1).getDay();

    // Empty cells before first day of month
    for (let i = 0; i < firstDay; i++) {
      miniGrid.createDiv({ cls: 'birthday-year-mini-cell empty' });
    }

    // Day cells
    for (let d = 1; d <= daysInMonth; d++) {
      const cell = miniGrid.createDiv({ cls: 'birthday-year-mini-cell' });
      cell.setText(String(d));
      const count = monthCounts[m].get(d) || 0;
      if (count > 0) {
        cell.addClass('has-birthday');
        if (count >= 4) cell.addClass('density-4');
        else if (count >= 2) cell.addClass('density-2');
        else cell.addClass('density-1');
      }
    }

    // Count label
    const totalInMonth = Array.from(monthCounts[m].values()).reduce((sum, c) => sum + c, 0);
    card.createEl('span', {
      cls: 'birthday-year-month-count',
      text: totalInMonth > 0 ? `${totalInMonth}人生日` : '',
    });
  }
}
