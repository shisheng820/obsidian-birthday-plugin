import { ItemView, WorkspaceLeaf, Notice, setIcon } from 'obsidian';
import { VIEW_TYPE_BIRTHDAY } from './types';
import type { BirthdayEntry, BirthdayPluginSettings } from './types';
import type BirthdayPlugin from './main';
import { sortByUpcomingBirthday, getDaysUntilNextBirthday, formatBirthdayDate, getAge, getCountdownLabel } from './utils';
import { renderStatsBar } from './components/StatsBar';
import { renderCardMinimal } from './components/CardMinimal';
import { renderCardPoker } from './components/CardPoker';
import { BirthdayEditModal } from './modal';

export class BirthdayDashboardView extends ItemView {
  private plugin: BirthdayPlugin;
  private birthdays: BirthdayEntry[] = [];
  private isWriting = false;
  private viewMode: BirthdayPluginSettings['viewMode'] = 'card';
  private expandedCardId: string | null = null;

  constructor(leaf: WorkspaceLeaf, plugin: BirthdayPlugin) {
    super(leaf);
    this.plugin = plugin;
    this.icon = 'cake';
    this.viewMode = plugin.settings.viewMode;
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

    // Stats bar
    renderStatsBar(content, this.birthdays);

    if (this.viewMode === 'card') {
      this.renderCardView(content);
    } else {
      this.renderListView(content);
    }

    // Listen for card expand events
    content.addEventListener('birthday-card-expand', ((e: CustomEvent) => {
      const entryId = e.detail.entryId;
      this.expandedCardId = this.expandedCardId === entryId ? null : entryId;
      this.render();
    }) as EventListener);
  }

  private renderHeader(container: HTMLElement): void {
    const header = container.createDiv({ cls: 'birthday-dashboard-header' });
    const titleRow = header.createDiv({ cls: 'birthday-dashboard-title-row' });
    const titleEl = titleRow.createEl('h2');
    const iconSpan = titleEl.createEl('span', { cls: 'birthday-title-icon' });
    setIcon(iconSpan, 'cake');
    titleEl.append(' 生日倒计时');

    const actionsGroup = titleRow.createDiv({ cls: 'birthday-header-actions' });

    // View mode toggle
    const toggleGroup = actionsGroup.createDiv({ cls: 'birthday-view-toggle' });

    const listBtn = toggleGroup.createEl('button', {
      cls: `birthday-toggle-btn ${this.viewMode === 'list' ? 'is-active' : ''}`,
      attr: { 'aria-label': '列表模式' },
    });
    setIcon(listBtn, 'list');
    listBtn.addEventListener('click', () => {
      if (this.viewMode !== 'list') {
        this.viewMode = 'list';
        this.plugin.settings.viewMode = 'list';
        this.plugin.saveSettings();
        this.render();
      }
    });

    const cardBtn = toggleGroup.createEl('button', {
      cls: `birthday-toggle-btn ${this.viewMode === 'card' ? 'is-active' : ''}`,
      attr: { 'aria-label': '卡片模式' },
    });
    setIcon(cardBtn, 'layout-grid');
    cardBtn.addEventListener('click', () => {
      if (this.viewMode !== 'card') {
        this.viewMode = 'card';
        this.plugin.settings.viewMode = 'card';
        this.plugin.saveSettings();
        this.render();
      }
    });

    // Add button
    const addBtn = actionsGroup.createEl('button', { cls: 'birthday-add-btn' });
    setIcon(addBtn, 'plus');
    addBtn.append(' 添加');
    addBtn.addEventListener('click', () => {
      const groups = this.birthdays.map((b) => b.group).filter(Boolean) as string[];
      new BirthdayEditModal(this.app, (entry) => {
        this.birthdays.push(entry);
        this.writeAndRefresh();
      }, undefined, groups).open();
    });
  }

  private renderCardView(container: HTMLElement): void {
    if (this.birthdays.length === 0) {
      const empty = container.createDiv({ cls: 'birthday-empty-state' });
      empty.createEl('p', { text: '还没有添加生日记录' });
      empty.createEl('p', { text: '点击上方按钮添加好友的生日吧' });
      return;
    }

    const sorted = sortByUpcomingBirthday(this.birthdays);
    const cardStyle = this.plugin.settings.cardStyle;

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

    const renderCard = cardStyle === 'poker' ? renderCardPoker : renderCardMinimal;
    const onUpdate = (updated: BirthdayEntry[]) => {
      this.birthdays = updated;
      this.writeAndRefresh();
    };

    // Today section
    if (todayEntries.length > 0) {
      const section = container.createDiv({ cls: 'birthday-section' });
      const title = section.createDiv({ cls: 'birthday-section-title today' });
      const dot = title.createEl('span', { cls: 'birthday-today-dot' });
      title.append(' 今天生日');

      const grid = section.createDiv({ cls: 'birthday-cards-grid' });
      for (let i = 0; i < todayEntries.length; i++) {
        renderCard({
          app: this.app,
          container: grid,
          entry: todayEntries[i],
          index: i,
          expandedCardId: this.expandedCardId,
          onUpdate,
          birthdays: this.birthdays,
        });
      }
    }

    // Upcoming section
    if (upcomingEntries.length > 0) {
      const section = container.createDiv({ cls: 'birthday-section' });
      section.createEl('div', {
        text: todayEntries.length > 0 ? '即将到来' : '所有生日',
        cls: 'birthday-section-title',
      });

      const grid = section.createDiv({ cls: 'birthday-cards-grid' });
      for (let i = 0; i < upcomingEntries.length; i++) {
        renderCard({
          app: this.app,
          container: grid,
          entry: upcomingEntries[i],
          index: todayEntries.length + i,
          expandedCardId: this.expandedCardId,
          onUpdate,
          birthdays: this.birthdays,
        });
      }
    }
  }

  private renderListView(container: HTMLElement): void {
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
      const section = container.createDiv({ cls: 'birthday-section' });
      const title = section.createEl('h3', { cls: 'birthday-section-title today' });
      const dot = title.createEl('span', { cls: 'birthday-today-dot' });
      title.append(' 今天生日');

      for (const entry of todayEntries) {
        this.renderListEntry(section, entry, true);
      }
    }

    if (upcomingEntries.length > 0) {
      const section = container.createDiv({ cls: 'birthday-section' });
      section.createEl('h3', {
        text: todayEntries.length > 0 ? '即将到来' : '所有生日',
        cls: 'birthday-section-title',
      });

      for (const entry of upcomingEntries) {
        this.renderListEntry(section, entry, false);
      }
    }
  }

  private renderListEntry(container: HTMLElement, entry: BirthdayEntry, isToday: boolean): void {
    const days = getDaysUntilNextBirthday(entry);
    const age = getAge(entry);
    const dateStr = formatBirthdayDate(entry);
    const ageDisplay = age !== null ? ` · ${age}岁` : '';

    const card = container.createDiv({ cls: 'birthday-entry-card' });
    if (isToday) card.addClass('birthday-today');

    const topRow = card.createDiv({ cls: 'birthday-entry-top' });
    topRow.createEl('span', { text: entry.name, cls: 'birthday-entry-name' });

    const rightGroup = topRow.createDiv({ cls: 'birthday-entry-right' });

    if (days !== null) {
      rightGroup.createEl('span', {
        text: getCountdownLabel(days),
        cls: `birthday-entry-days ${isToday ? 'days-today' : ''}`,
      });
    } else {
      rightGroup.createEl('span', { text: '日期无效', cls: 'birthday-entry-days error' });
    }

    const actions = rightGroup.createDiv({ cls: 'birthday-card-actions' });

    const editBtn = actions.createEl('button', { cls: 'birthday-action-btn edit' });
    setIcon(editBtn, 'pencil');
    editBtn.setAttribute('aria-label', '编辑');
    editBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const groups = this.birthdays.map((b) => b.group).filter(Boolean) as string[];
      new BirthdayEditModal(this.app, (updated) => {
        const idx = this.birthdays.findIndex((b) => b.id === updated.id);
        if (idx !== -1) {
          this.birthdays[idx] = updated;
          this.writeAndRefresh();
        }
      }, entry, groups).open();
    });

    const delBtn = actions.createEl('button', { cls: 'birthday-action-btn delete' });
    setIcon(delBtn, 'trash-2');
    delBtn.setAttribute('aria-label', '删除');
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.birthdays = this.birthdays.filter((b) => b.id !== entry.id);
      this.writeAndRefresh();
      new Notice(`已删除 ${entry.name} 的生日记录`);
    });

    const pinBtn = actions.createEl('button', {
      cls: `birthday-action-btn pin ${entry.pinned ? 'is-pinned' : ''}`,
    });
    setIcon(pinBtn, entry.pinned ? 'pin' : 'pin-off');
    pinBtn.setAttribute('aria-label', entry.pinned ? '取消置顶' : '置顶');
    pinBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      entry.pinned = entry.pinned ? undefined : true;
      if (!entry.pinned) entry.pinOrder = undefined;
      this.writeAndRefresh();
    });

    // Pin order buttons (only when pinned)
    if (entry.pinned) {
      const upBtn = actions.createEl('button', { cls: 'birthday-action-btn' });
      setIcon(upBtn, 'arrow-up');
      upBtn.setAttribute('aria-label', '上移');
      upBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const pinned = this.birthdays.filter((b) => b.pinned);
        const maxOrder = Math.max(0, ...pinned.map((b) => b.pinOrder ?? 0));
        entry.pinOrder = maxOrder + 1;
        this.writeAndRefresh();
      });

      const downBtn = actions.createEl('button', { cls: 'birthday-action-btn' });
      setIcon(downBtn, 'arrow-down');
      downBtn.setAttribute('aria-label', '下移');
      downBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const pinned = this.birthdays.filter((b) => b.pinned);
        const minOrder = Math.min(0, ...pinned.map((b) => b.pinOrder ?? 0));
        entry.pinOrder = minOrder - 1;
        this.writeAndRefresh();
      });
    }

    const bottomRow = card.createDiv({ cls: 'birthday-entry-bottom' });
    bottomRow.createEl('span', { text: `${dateStr}${ageDisplay}`, cls: 'birthday-entry-date' });

    if (entry.notes) {
      card.createEl('div', { text: entry.notes, cls: 'birthday-entry-notes' });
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
