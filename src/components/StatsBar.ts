import { setIcon } from 'obsidian';
import type { BirthdayEntry } from '../types';
import { getDaysUntilNextBirthday } from '../utils';

/**
 * Renders a stats summary bar showing total count, today's birthdays, and upcoming within 30 days.
 */
export function renderStatsBar(container: HTMLElement, birthdays: BirthdayEntry[]): void {
  const bar = container.createDiv({ cls: 'birthday-stats-bar' });

  let todayCount = 0;
  let within30Count = 0;

  for (const entry of birthdays) {
    const days = getDaysUntilNextBirthday(entry);
    if (days === 0) todayCount++;
    else if (days !== null && days <= 30) within30Count++;
  }

  // Total chip
  const totalChip = bar.createDiv({ cls: 'birthday-stats-chip' });
  totalChip.createEl('span', { cls: 'birthday-stats-num', text: String(birthdays.length) });
  totalChip.createEl('span', { cls: 'birthday-stats-label', text: '总记录' });

  // Today chip
  const todayChip = bar.createDiv({ cls: 'birthday-stats-chip' });
  if (todayCount > 0) {
    todayChip.createEl('span', { cls: 'birthday-stats-dot' });
    todayChip.createEl('span', {
      cls: 'birthday-stats-num birthday-stats-today',
      text: String(todayCount),
    });
  } else {
    todayChip.createEl('span', { cls: 'birthday-stats-num', text: '0' });
  }
  todayChip.createEl('span', { cls: 'birthday-stats-label', text: '今日生日' });

  // Within 30 days chip
  const soonChip = bar.createDiv({ cls: 'birthday-stats-chip' });
  soonChip.createEl('span', {
    cls: 'birthday-stats-num birthday-stats-soon',
    text: String(within30Count),
  });
  soonChip.createEl('span', { cls: 'birthday-stats-label', text: '30天内' });
}
