import { ItemView, WorkspaceLeaf, Notice, setIcon } from 'obsidian';
import { VIEW_TYPE_BIRTHDAY } from './types';
import type { BirthdayEntry, BirthdayPluginSettings } from './types';
import type BirthdayPlugin from './main';
import { sortByUpcomingBirthday, getDaysUntilNextBirthday, formatBirthdayDate, getAge, getCountdownLabel } from './utils';
import { renderStatsBar } from './components/StatsBar';
import { renderCardMinimal } from './components/CardMinimal';
import { renderCardPoker } from './components/CardPoker';
import { renderFilterBar } from './components/FilterBar';
import type { FilterState } from './components/FilterBar';
import { renderMonthCalendar } from './components/MonthCalendar';
import { renderYearHeatmap } from './components/YearHeatmap';
import { BirthdayEditModal } from './modal';

export class BirthdayDashboardView extends ItemView {
  private plugin: BirthdayPlugin;
  private birthdays: BirthdayEntry[] = [];
  private isWriting = false;
  private viewMode: BirthdayPluginSettings['viewMode'] = 'card';
  private calendarYear: number = new Date().getFullYear();
  private calendarMonth: number = new Date().getMonth() + 1;
  private expandedCardId: string | null = null;
  private filterState: FilterState = {
    searchQuery: '',
    selectedGroup: '',
    monthFilter: '',
  };
  private filterBarApi: { getState: () => FilterState; updateGroups: (entries: BirthdayEntry[]) => void } | null = null;
  private confettiShownDate: string = '';
  private contentEl: HTMLElement | null = null;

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

    this.contentEl = containerEl.createDiv({ cls: 'birthday-dashboard-content' });
    const content = this.contentEl;

    // FilterBar
    this.renderFilterBar(content);

    // Body (stats + view content)
    this.renderBody(content);

    // Listen for card expand events
    content.addEventListener('birthday-card-expand', ((e: CustomEvent) => {
      const entryId = e.detail.entryId;
      this.expandedCardId = this.expandedCardId === entryId ? null : entryId;
      this.render();
    }) as EventListener);
  }

  private applyFilter(entries: BirthdayEntry[]): BirthdayEntry[] {
    let filtered = entries;

    if (this.filterState.searchQuery) {
      const q = this.filterState.searchQuery.toLowerCase();
      filtered = filtered.filter((e) => e.name.toLowerCase().includes(q));
    }

    if (this.filterState.selectedGroup) {
      filtered = filtered.filter((e) => (e.group || '') === this.filterState.selectedGroup);
    }

    if (this.filterState.monthFilter) {
      const now = new Date();
      let targetMonth = now.getMonth() + 1;
      if (this.filterState.monthFilter === 'next') {
        targetMonth = targetMonth === 12 ? 1 : targetMonth + 1;
      }
      filtered = filtered.filter((e) => {
        const days = getDaysUntilNextBirthday(e);
        if (days === null) return false;
        const target = new Date();
        target.setDate(target.getDate() + days);
        return (target.getMonth() + 1) === targetMonth;
      });
    }

    return filtered;
  }

  private renderFilterBar(container: HTMLElement): void {
    this.filterBarApi = renderFilterBar({
      container,
      entries: this.birthdays,
      groupOrder: this.plugin.settings.groupOrder,
      initialState: this.filterState,
      onFilterChange: (state) => {
        this.filterState = state;
        this.renderBody(container);
      },
    });
  }

  private renderBody(container: HTMLElement): void {
    // Remove existing content below FilterBar
    const existingStats = container.querySelector('.birthday-stats-bar');
    if (existingStats) existingStats.remove();
    container.querySelectorAll('.birthday-section, .birthday-empty-state, .birthday-calendar-mount').forEach((el) => el.remove());

    const filtered = this.applyFilter(this.birthdays);

    // Stats bar (filtered numbers)
    renderStatsBar(container, filtered);

    // View content based on mode
    if (this.viewMode === 'card') {
      this.renderCardView(container, filtered);
    } else if (this.viewMode === 'list') {
      this.renderListView(container, filtered);
    } else if (this.viewMode === 'month') {
      this.renderMonthView(container, filtered);
    } else if (this.viewMode === 'year') {
      this.renderYearView(container, filtered);
    }
  }

  private renderMonthView(container: HTMLElement, entries: BirthdayEntry[]): void {
    if (entries.length === 0) {
      const empty = container.createDiv({ cls: 'birthday-empty-state' });
      empty.createEl('p', { text: '还没有添加生日记录' });
      return;
    }

    const mountPoint = container.createDiv({ cls: 'birthday-calendar-mount' });

    const doRender = () => {
      mountPoint.empty();
      renderMonthCalendar({
        container: mountPoint,
        entries,
        year: this.calendarYear,
        month: this.calendarMonth,
        onNavigate: (year, month) => {
          this.calendarYear = year;
          this.calendarMonth = month;
          doRender();
        },
        onEntryClick: (entry) => {
          const groups = this.birthdays.map((b) => b.group).filter(Boolean) as string[];
          new BirthdayEditModal(this.app, (updated) => {
            const idx = this.birthdays.findIndex((b) => b.id === updated.id);
            if (idx !== -1) {
              this.birthdays[idx] = updated;
              this.writeAndRefresh();
            }
          }, entry, groups).open();
        },
      });
    };

    doRender();
  }

  private renderYearView(container: HTMLElement, entries: BirthdayEntry[]): void {
    if (entries.length === 0) {
      const empty = container.createDiv({ cls: 'birthday-empty-state' });
      empty.createEl('p', { text: '还没有添加生日记录' });
      return;
    }

    const mountPoint = container.createDiv({ cls: 'birthday-calendar-mount' });

    renderYearHeatmap({
      container: mountPoint,
      entries,
      year: this.calendarYear,
      onMonthClick: (month) => {
        this.calendarMonth = month;
        this.viewMode = 'month';
        this.plugin.settings.viewMode = 'month';
        this.plugin.saveSettings();
        this.render();
      },
    });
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

    const modes: { mode: string; icon: string; label: string }[] = [
      { mode: 'list', icon: 'list', label: '列表' },
      { mode: 'card', icon: 'layout-grid', label: '卡片' },
      { mode: 'month', icon: 'calendar-days', label: '月历' },
      { mode: 'year', icon: 'calendar', label: '年历' },
    ];

    for (const { mode, icon, label } of modes) {
      const btn = toggleGroup.createEl('button', {
        cls: `birthday-toggle-btn ${this.viewMode === mode ? 'is-active' : ''}`,
        attr: { 'aria-label': label },
      });
      setIcon(btn, icon);
      btn.addEventListener('click', () => {
        if (this.viewMode !== mode) {
          this.viewMode = mode as BirthdayPluginSettings['viewMode'];
          this.plugin.settings.viewMode = mode as BirthdayPluginSettings['viewMode'];
          this.plugin.saveSettings();
          this.render();
        }
      });
    }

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

  private renderCardView(container: HTMLElement, entries: BirthdayEntry[]): void {
    if (entries.length === 0) {
      const empty = container.createDiv({ cls: 'birthday-empty-state' });
      empty.createEl('p', { text: '还没有添加生日记录' });
      empty.createEl('p', { text: '点击上方按钮添加好友的生日吧' });
      return;
    }

    const sorted = sortByUpcomingBirthday(entries);
    const cardStyle = this.plugin.settings.cardStyle;
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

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
        this.renderWithErrorBoundary(grid, () => {
          renderCard({
            app: this.app,
            container: grid,
            entry: todayEntries[i],
            index: i,
            expandedCardId: this.expandedCardId,
            onUpdate,
            birthdays: this.birthdays,
          });
        }, todayEntries[i].name);

        if (this.plugin.settings.celebrationEffects && !this.confettiShownDate) {
          const lastCard = grid.lastElementChild;
          if (lastCard instanceof HTMLElement) {
            this.addConfetti(lastCard);
          }
        }
      }
    }

    if (this.confettiShownDate !== todayStr) {
      this.confettiShownDate = todayStr;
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
        this.renderWithErrorBoundary(grid, () => {
          renderCard({
            app: this.app,
            container: grid,
            entry: upcomingEntries[i],
            index: todayEntries.length + i,
            expandedCardId: this.expandedCardId,
            onUpdate,
            birthdays: this.birthdays,
          });
        }, upcomingEntries[i].name);
      }
    }
  }

  private renderListView(container: HTMLElement, entries: BirthdayEntry[]): void {
    if (entries.length === 0) {
      const empty = container.createDiv({ cls: 'birthday-empty-state' });
      empty.createEl('p', { text: '还没有添加生日记录' });
      empty.createEl('p', { text: '点击上方按钮添加好友的生日吧' });
      return;
    }

    const sorted = sortByUpcomingBirthday(entries);
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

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
        this.renderWithErrorBoundary(section, () => {
          this.renderListEntry(section, entry, true);
        }, entry.name);

        if (this.plugin.settings.celebrationEffects && !this.confettiShownDate) {
          const lastCard = section.lastElementChild;
          if (lastCard instanceof HTMLElement) {
            this.addConfetti(lastCard);
          }
        }
      }

      if (this.confettiShownDate !== todayStr) {
        this.confettiShownDate = todayStr;
      }
    }

    if (upcomingEntries.length > 0) {
      const section = container.createDiv({ cls: 'birthday-section' });
      section.createEl('h3', {
        text: todayEntries.length > 0 ? '即将到来' : '所有生日',
        cls: 'birthday-section-title',
      });

      for (const entry of upcomingEntries) {
        this.renderWithErrorBoundary(section, () => {
          this.renderListEntry(section, entry, false);
        }, entry.name);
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

  private renderWithErrorBoundary(
    container: HTMLElement,
    renderFn: () => void,
    entryName: string,
  ): void {
    try {
      renderFn();
    } catch (e) {
      console.error(`[BirthdayPlugin] Failed to render card for ${entryName}:`, e);
      const errorCard = container.createDiv({ cls: 'birthday-card birthday-card-error' });
      errorCard.createEl('span', { text: `⚠️ ${entryName} 加载失败`, cls: 'birthday-card-error-text' });
    }
  }

  private async writeAndRefresh(): Promise<void> {
    // Check for potential duplicates (soft warning only)
    const seen = new Map<string, BirthdayEntry>();
    for (const entry of this.birthdays) {
      const key = `${entry.name}|${entry.month}|${entry.day}|${entry.calendarType}`;
      const existing = seen.get(key);
      if (existing && existing.id !== entry.id) {
        console.warn(`[BirthdayPlugin] Possible duplicate: ${entry.name} appears multiple times`);
      }
      seen.set(key, entry);
    }

    this.isWriting = true;
    await this.plugin.writeBirthdaysToFile(this.birthdays);
    this.isWriting = false;
    // Sync group dropdown with latest data
    this.filterBarApi?.updateGroups(this.birthdays);
    // Only re-render body to preserve filter bar state and CSS animations
    if (this.contentEl) {
      this.renderBody(this.contentEl);
    } else {
      this.render();
    }
  }

  async onFileChanged(): Promise<void> {
    if (this.isWriting) return;
    await this.refreshData();
    this.render();
  }

  private addConfetti(cardEl: HTMLElement): void {
    if (!cardEl) return;
    cardEl.addClass('birthday-card-today');

    const confetti = cardEl.createDiv({ cls: 'birthday-confetti' });
    const colors = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff922b', '#cc5de8'];

    for (let i = 0; i < 20; i++) {
      const piece = confetti.createDiv({ cls: 'birthday-confetti-piece' });
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
      piece.style.animationDuration = `${2 + Math.random() * 3}s`;
      piece.style.animationDelay = `${Math.random() * 2}s`;
      piece.style.width = `${4 + Math.random() * 6}px`;
      piece.style.height = piece.style.width;
    }

    // Click to dismiss
    cardEl.addEventListener('click', () => {
      confetti.remove();
    }, { once: true });
  }
}
