import { ItemView, WorkspaceLeaf } from 'obsidian';
import { VIEW_TYPE_BIRTHDAY } from './types';
import type { BirthdayPluginSettings, BirthdayEntry } from './types';
import {
  getDaysUntilNextBirthday,
  formatBirthdayDate,
  getCountdownLabel,
  getAge,
  sortByUpcomingBirthday,
} from './utils';

export class BirthdayView extends ItemView {
  private settings: BirthdayPluginSettings;

  constructor(leaf: WorkspaceLeaf, settings: BirthdayPluginSettings) {
    super(leaf);
    this.settings = settings;
    this.icon = 'cake';
  }

  getViewType(): string {
    return VIEW_TYPE_BIRTHDAY;
  }

  getDisplayText(): string {
    return '生日倒计时';
  }

  getIcon(): string {
    return 'cake';
  }

  /**
   * Refresh the view with updated settings
   */
  updateSettings(settings: BirthdayPluginSettings): void {
    this.settings = settings;
    this.refresh();
  }

  /**
   * Refresh the display
   */
  refresh(): void {
    const { containerEl } = this;
    containerEl.empty();
    this.renderContent(containerEl);
  }

  async onOpen(): Promise<void> {
    this.refresh();
  }

  private renderContent(containerEl: HTMLElement): void {
    containerEl.empty();
    containerEl.addClass('birthday-view-container');

    // Header
    const header = containerEl.createDiv({ cls: 'birthday-view-header' });
    header.createEl('h2', { text: '🎂 生日倒计时' });

    const entries = this.settings.birthdays;

    if (entries.length === 0) {
      const empty = containerEl.createDiv({ cls: 'birthday-view-empty' });
      empty.createEl('p', { text: '还没有添加生日记录' });
      empty.createEl('p', { text: '在设置中添加吧 ✨' });
      return;
    }

    // Sort entries by upcoming birthday
    const sorted = sortByUpcomingBirthday(entries);

    // Today's birthdays first, then upcoming
    const todayEntries: BirthdayEntry[] = [];
    const upcomingEntries: BirthdayEntry[] = [];

    for (const entry of sorted) {
      const days = getDaysUntilNextBirthday(entry);
      if (days === 0) {
        todayEntries.push(entry);
      } else {
        upcomingEntries.push(entry);
      }
    }

    // Today's birthdays section
    if (todayEntries.length > 0) {
      const todaySection = containerEl.createDiv({ cls: 'birthday-section' });
      todaySection.createEl('h3', { text: '🎉 今天生日', cls: 'birthday-section-title today' });

      for (const entry of todayEntries) {
        this.renderEntryCard(todaySection, entry, true);
      }
    }

    // Upcoming birthdays
    if (upcomingEntries.length > 0) {
      const upcomingSection = containerEl.createDiv({ cls: 'birthday-section' });
      upcomingSection.createEl('h3', {
        text: todayEntries.length > 0 ? '即将到来' : '所有生日',
        cls: 'birthday-section-title',
      });

      for (const entry of upcomingEntries) {
        this.renderEntryCard(upcomingSection, entry, false);
      }
    }
  }

  private renderEntryCard(container: HTMLElement, entry: BirthdayEntry, isToday: boolean): void {
    const days = getDaysUntilNextBirthday(entry);
    const age = getAge(entry);
    const dateStr = formatBirthdayDate(entry);
    const ageDisplay = age !== null ? ` · ${age}岁` : '';

    const card = container.createDiv({ cls: 'birthday-entry-card' });
    if (isToday) card.addClass('birthday-today');

    // Top row: name and countdown
    const topRow = card.createDiv({ cls: 'birthday-entry-top' });

    const nameEl = topRow.createEl('span', {
      text: entry.name,
      cls: 'birthday-entry-name',
    });

    if (days !== null) {
      const label = getCountdownLabel(days);
      const daysEl = topRow.createEl('span', {
        text: label,
        cls: `birthday-entry-days ${isToday ? 'days-today' : ''}`,
      });
    } else {
      topRow.createEl('span', {
        text: '日期无效',
        cls: 'birthday-entry-days error',
      });
    }

    // Bottom row: date and age
    const bottomRow = card.createDiv({ cls: 'birthday-entry-bottom' });
    bottomRow.createEl('span', {
      text: `${dateStr}${ageDisplay}`,
      cls: 'birthday-entry-date',
    });

    // Notes
    if (entry.notes) {
      card.createEl('div', {
        text: entry.notes,
        cls: 'birthday-entry-notes',
      });
    }
  }
}
