import { ItemView, WorkspaceLeaf, MarkdownRenderer, TFile, Notice } from 'obsidian';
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
  private mode: 'dashboard' | 'markdown' = 'dashboard';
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

  /**
   * Refresh birthdays from the markdown file
   */
  async refreshData(): Promise<void> {
    this.birthdays = await this.plugin.readBirthdaysFromFile();
  }

  /**
   * Full re-render of the view
   */
  render(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass('birthday-dashboard-container');

    this.renderHeader(containerEl);

    if (this.mode === 'dashboard') {
      this.renderDashboard(containerEl);
    } else {
      this.renderMarkdownPreview(containerEl);
    }
  }

  /**
   * View header with mode toggle
   */
  private renderHeader(container: HTMLElement): void {
    const header = container.createDiv({ cls: 'birthday-dashboard-header' });

    const titleRow = header.createDiv({ cls: 'birthday-dashboard-title-row' });
    titleRow.createEl('h2', { text: '🎂 生日倒计时' });

    // Mode toggle buttons
    const toggleGroup = titleRow.createDiv({ cls: 'birthday-mode-toggle' });

    const dashBtn = toggleGroup.createEl('button', {
      cls: `birthday-mode-btn ${this.mode === 'dashboard' ? 'is-active' : ''}`,
      attr: { 'data-mode': 'dashboard' },
    });
    dashBtn.textContent = '🎉 生日面板';
    dashBtn.addEventListener('click', () => {
      this.mode = 'dashboard';
      this.render();
    });

    const mdBtn = toggleGroup.createEl('button', {
      cls: `birthday-mode-btn ${this.mode === 'markdown' ? 'is-active' : ''}`,
      attr: { 'data-mode': 'markdown' },
    });
    mdBtn.textContent = '📄 Markdown';
    mdBtn.addEventListener('click', () => {
      this.mode = 'markdown';
      this.render();
    });
  }

  /**
   * Dashboard mode: cards with countdown + CRUD
   */
  private renderDashboard(container: HTMLElement): void {
    const content = container.createDiv({ cls: 'birthday-dashboard-content' });

    // Add button
    const addBtn = content.createEl('button', { cls: 'birthday-add-btn' });
    addBtn.textContent = '＋ 添加生日';
    addBtn.addEventListener('click', () => {
      new BirthdayEditModal(this.app, (entry) => {
        this.birthdays.push(entry);
        this.writeAndRefresh();
      }).open();
    });

    if (this.birthdays.length === 0) {
      const empty = content.createDiv({ cls: 'birthday-empty-state' });
      empty.createEl('p', { text: '还没有添加生日记录 🎂' });
      empty.createEl('p', { text: '点击上方按钮添加好友的生日吧 ✨' });
      return;
    }

    // Sort entries by upcoming birthday
    const sorted = sortByUpcomingBirthday(this.birthdays);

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
      const todaySection = content.createDiv({ cls: 'birthday-section' });
      todaySection.createEl('h3', {
        text: '🎉 今天生日',
        cls: 'birthday-section-title today',
      });

      for (const entry of todayEntries) {
        this.renderEntryCard(todaySection, entry, true);
      }
    }

    // Upcoming birthdays
    if (upcomingEntries.length > 0) {
      const upcomingSection = content.createDiv({ cls: 'birthday-section' });
      upcomingSection.createEl('h3', {
        text: todayEntries.length > 0 ? '即将到来' : '所有生日',
        cls: 'birthday-section-title',
      });

      for (const entry of upcomingEntries) {
        this.renderEntryCard(upcomingSection, entry, false);
      }
    }
  }

  /**
   * Render a single birthday card with edit/delete
   */
  private renderEntryCard(container: HTMLElement, entry: BirthdayEntry, isToday: boolean): void {
    const days = getDaysUntilNextBirthday(entry);
    const age = getAge(entry);
    const dateStr = formatBirthdayDate(entry);
    const ageDisplay = age !== null ? ` · ${age}岁` : '';

    const card = container.createDiv({ cls: 'birthday-entry-card' });
    if (isToday) card.addClass('birthday-today');

    // Top row: name, countdown, action buttons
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

    // Action buttons
    const actions = rightGroup.createDiv({ cls: 'birthday-card-actions' });

    // Edit button
    const editBtn = actions.createEl('button', { cls: 'birthday-action-btn edit' });
    editBtn.innerHTML = '✏️';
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
    delBtn.innerHTML = '🗑️';
    delBtn.setAttribute('aria-label', '删除');
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.birthdays = this.birthdays.filter((e) => e.id !== entry.id);
      this.writeAndRefresh();
      new Notice(`已删除 ${entry.name} 的生日记录`);
    });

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

  /**
   * Markdown mode: render the birthday file using Obsidian's MarkdownRenderer
   */
  private async renderMarkdownPreview(container: HTMLElement): Promise<void> {
    const content = container.createDiv({ cls: 'birthday-md-preview' });

    try {
      const filePath = this.plugin.settings.birthdayFilePath;
      const file = this.app.vault.getAbstractFileByPath(filePath);

      if (!(file instanceof TFile)) {
        content.createEl('p', {
          text: `文件 "${filePath}" 不存在，请在设置中配置或先在仪表盘添加生日记录。`,
          cls: 'birthday-empty-state',
        });
        return;
      }

      const fileContent = await this.app.vault.read(file);

      await MarkdownRenderer.render(
        this.app,
        fileContent,
        content,
        filePath,
        this
      );
    } catch (e) {
      console.error('Failed to render markdown:', e);
      content.createEl('p', {
        text: '渲染 Markdown 失败，请检查文件内容。',
        cls: 'birthday-empty-state',
      });
    }
  }

  /**
   * Write birthdays to file and refresh
   */
  private async writeAndRefresh(): Promise<void> {
    this.isWriting = true;
    await this.plugin.writeBirthdaysToFile(this.birthdays);
    this.isWriting = false;
    this.render();
  }

  /**
   * Called when the birthday file might have changed externally
   */
  async onFileChanged(): Promise<void> {
    if (this.isWriting) return;
    await this.refreshData();
    this.render();
  }
}
