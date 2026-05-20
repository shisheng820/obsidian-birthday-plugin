import { ItemView, WorkspaceLeaf, Notice, setIcon } from 'obsidian';
import { VIEW_TYPE_BIRTHDAY } from './types';
import type { BirthdayEntry } from './types';
import type BirthdayPlugin from './main';
import {
  getDaysUntilNextBirthday,
  formatBirthdayDate,
  getCountdownLabel,
  getAge,
  sortByUpcomingBirthday,
} from './utils';
import { BirthdayEditModal } from './modal';

export class BirthdayDashboardView extends ItemView {
  private plugin: BirthdayPlugin;
  private birthdays: BirthdayEntry[] = [];
  private isWriting = false;

  constructor(leaf: WorkspaceLeaf, plugin: BirthdayPlugin) {
    super(leaf);
    this.plugin = plugin;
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

  async onOpen(): Promise<void> {
    await this.refreshData();
    this.render();
  }

  async refreshData(): Promise<void> {
    this.birthdays = await this.plugin.readBirthdaysFromFile();
  }

  render(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass('birthday-dashboard-container');

    this.renderHeader(containerEl);

    const content = containerEl.createDiv({ cls: 'birthday-dashboard-content' });
    this.renderDashboard(content);
  }

  private renderHeader(container: HTMLElement): void {
    const header = container.createDiv({ cls: 'birthday-dashboard-header' });
    const titleRow = header.createDiv({ cls: 'birthday-dashboard-title-row' });
    const titleEl = titleRow.createEl('h2');
    const iconSpan = titleEl.createEl('span', { cls: 'birthday-title-icon' });
    setIcon(iconSpan, 'cake');
    titleEl.append(' 生日倒计时');
  }

  private renderDashboard(container: HTMLElement): void {
    // Add button
    const addBtnRow = container.createDiv({ cls: 'birthday-add-row' });
    const addBtn = addBtnRow.createEl('button', { cls: 'birthday-add-btn' });
    setIcon(addBtn, 'plus');
    addBtn.append(' 添加生日');
    addBtn.addEventListener('click', () => {
      new BirthdayEditModal(this.app, (entry) => {
        this.birthdays.push(entry);
        this.writeAndRefresh();
      }).open();
    });

    if (this.birthdays.length === 0) {
      const empty = container.createDiv({ cls: 'birthday-empty-state' });
      empty.createEl('p', { text: '还没有添加生日记录' });
      empty.createEl('p', { text: '点击上方按钮添加好友的生日吧' });
      return;
    }

    const sorted = sortByUpcomingBirthday(this.birthdays);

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

    if (todayEntries.length > 0) {
      const todaySection = container.createDiv({ cls: 'birthday-section' });
      const todayTitle = todaySection.createEl('h3', {
        text: '今天生日',
        cls: 'birthday-section-title today',
      });
      const dot = todayTitle.createEl('span', { cls: 'birthday-today-dot' });
      todayTitle.prepend(dot);

      for (const entry of todayEntries) {
        this.renderEntryCard(todaySection, entry, true);
      }
    }

    if (upcomingEntries.length > 0) {
      const upcomingSection = container.createDiv({ cls: 'birthday-section' });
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
    const ageDisplay = age !== null ? ` \u00B7 ${age}\u5C81` : '';

    const card = container.createDiv({ cls: 'birthday-entry-card' });
    if (isToday) card.addClass('birthday-today');

    const topRow = card.createDiv({ cls: 'birthday-entry-top' });

    const nameEl = topRow.createEl('span', {
      text: entry.name,
      cls: 'birthday-entry-name',
    });

    const rightGroup = topRow.createDiv({ cls: 'birthday-entry-right' });

    if (days !== null) {
      const label = getCountdownLabel(days);
      rightGroup.createEl('span', {
        text: label,
        cls: `birthday-entry-days ${isToday ? 'days-today' : ''}`,
      });
    } else {
      rightGroup.createEl('span', {
        text: '日期无效',
        cls: 'birthday-entry-days error',
      });
    }

    const actions = rightGroup.createDiv({ cls: 'birthday-card-actions' });

    // Edit button
    const editBtn = actions.createEl('button', { cls: 'birthday-action-btn edit' });
    setIcon(editBtn, 'pencil');
    editBtn.setAttribute('aria-label', '编辑');
    editBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      new BirthdayEditModal(this.app, (updated) => {
        const idx = this.birthdays.findIndex((e) => e.id === updated.id);
        if (idx !== -1) {
          this.birthdays[idx] = updated;
          this.writeAndRefresh();
        }
      }, entry).open();
    });

    // Delete button
    const delBtn = actions.createEl('button', { cls: 'birthday-action-btn delete' });
    setIcon(delBtn, 'trash-2');
    delBtn.setAttribute('aria-label', '删除');
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.birthdays = this.birthdays.filter((e) => e.id !== entry.id);
      this.writeAndRefresh();
      new Notice(`已删除 ${entry.name} 的生日记录`);
    });

    // Pin/Unpin button
    const pinBtn = actions.createEl('button', {
      cls: `birthday-action-btn pin ${entry.pinned ? 'is-pinned' : ''}`,
    });
    setIcon(pinBtn, entry.pinned ? 'pin' : 'pin-off');
    pinBtn.setAttribute('aria-label', entry.pinned ? '取消置顶' : '置顶');
    pinBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      entry.pinned = entry.pinned ? undefined : true;
      this.writeAndRefresh();
    });

    const bottomRow = card.createDiv({ cls: 'birthday-entry-bottom' });
    bottomRow.createEl('span', {
      text: `${dateStr}${ageDisplay}`,
      cls: 'birthday-entry-date',
    });

    if (entry.notes) {
      card.createEl('div', {
        text: entry.notes,
        cls: 'birthday-entry-notes',
      });
    }
  }

  private async writeAndRefresh(): Promise<void> {
    this.isWriting = true;
    await this.plugin.writeBirthdaysToFile(this.birthdays);
    this.isWriting = false;
    this.render();
  }

  async onFileChanged(): Promise<void> {
    if (this.isWriting) return;
    await this.refreshData();
    this.render();
  }
}
