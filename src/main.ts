import { Plugin, Notice, addIcon, TFile, normalizePath } from 'obsidian';
import { DEFAULT_SETTINGS, VIEW_TYPE_BIRTHDAY, DEFAULT_NOTIFICATION_STATE } from './types';
import type { BirthdayPluginSettings, BirthdayEntry, NotificationState } from './types';
import { getDaysUntilNextBirthday } from './utils';
import { BirthdaySettingTab } from './settings';
import { BirthdayDashboardView } from './views';

// Custom SVG icon for the ribbon
const CAKE_ICON = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <rect x="20" y="60" width="60" height="25" rx="3" fill="currentColor"/>
  <rect x="15" y="55" width="70" height="10" rx="3" fill="currentColor"/>
  <ellipse cx="50" cy="50" rx="25" ry="10" fill="currentColor" opacity="0.8"/>
  <circle cx="35" cy="45" r="4" fill="currentColor" opacity="0.6"/>
  <circle cx="50" cy="42" r="4" fill="currentColor" opacity="0.6"/>
  <circle cx="65" cy="45" r="4" fill="currentColor" opacity="0.6"/>
  <circle cx="42" cy="35" r="3" fill="currentColor" opacity="0.5"/>
  <circle cx="58" cy="35" r="3" fill="currentColor" opacity="0.5"/>
  <circle cx="50" cy="28" r="3" fill="currentColor" opacity="0.4"/>
</svg>`;

// Custom SVG icon for list view mode
const LIST_ICON = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <rect x="10" y="20" width="80" height="16" rx="4" fill="currentColor"/>
  <rect x="10" y="42" width="80" height="16" rx="4" fill="currentColor"/>
  <rect x="10" y="64" width="80" height="16" rx="4" fill="currentColor"/>
</svg>`;

// Custom SVG icon for card/grid view mode
const GRID_ICON = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <rect x="10" y="10" width="35" height="35" rx="6" fill="currentColor"/>
  <rect x="55" y="10" width="35" height="35" rx="6" fill="currentColor"/>
  <rect x="10" y="55" width="35" height="35" rx="6" fill="currentColor"/>
  <rect x="55" y="55" width="35" height="35" rx="6" fill="currentColor"/>
</svg>`;

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}

/** Replace pipe chars in a cell to avoid breaking markdown table columns. */
function escapeCell(s: string): string {
  return s.replace(/\|/g, '｜');
}

/** Restore full-width pipes back to ASCII pipes. */
function unescapeCell(s: string): string {
  return s.replace(/｜/g, '|');
}

/**
 * Parse a markdown table section into birthday entries.
 * Expects format:
 *   | 名字 | 月份 | 日期 | 历法 | 出生年 | 备注 | 置顶 | 排序 | 分组 |
 *   | --- | --- | --- | --- | --- | --- | --- | --- | --- |
 *   | 张三 | 5 | 20 | 公历 | 1990 | 好友 | yes | 1 | 家人 |
 */
function parseBirthdayTable(content: string): BirthdayEntry[] {
  const lines = content.split('\n');
  const entries: BirthdayEntry[] = [];
  let inTable = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (line.startsWith('|') && line.includes('名字') && !inTable) {
      inTable = true;
      i++; // skip separator line
      continue;
    }

    if (inTable) {
      if (!line.startsWith('|')) {
        inTable = false;
        continue;
      }

      const cols = line.split('|').map((c) => c.trim()).slice(1, -1);
      if (cols.length < 3) continue;

      const name = unescapeCell(cols[0]);
      const month = parseInt(cols[1]);
      const day = parseInt(cols[2]);
      if (!name || isNaN(month) || isNaN(day)) continue;

      // Data validation
      if (month < 1 || month > 12) {
        console.warn(`[BirthdayPlugin] Skipping entry "${name}": invalid month ${month}`);
        continue;
      }
      const calendarTypeStr = cols[3] || '';
      let calendarType: 'gregorian' | 'lunar' | 'lunar-leap' = 'gregorian';
      if (calendarTypeStr.includes('闰')) {
        calendarType = 'lunar-leap';
      } else if (calendarTypeStr.includes('农历')) {
        calendarType = 'lunar';
      }

      const maxDay = calendarType === 'gregorian' ? 31 : 30;
      if (day < 1 || day > maxDay) {
        console.warn(`[BirthdayPlugin] Skipping entry "${name}": invalid day ${day} for ${calendarType}`);
        continue;
      }

      const birthYearRaw = cols[4] ? parseInt(cols[4]) : undefined;
      const birthYear = (birthYearRaw !== undefined && !isNaN(birthYearRaw) && birthYearRaw >= 1900)
        ? birthYearRaw : undefined;
      if (birthYearRaw !== undefined && birthYear === undefined) {
        console.warn(`[BirthdayPlugin] Invalid birthYear "${cols[4]}" for "${name}", cleared`);
      }

      const notes = cols[5] ? unescapeCell(cols[5]) : '';
      const pinned = cols[6]?.trim().toLowerCase() === 'yes' ? true : undefined;
      const pinOrderRaw = cols[7] ? parseInt(cols[7]) : undefined;
      const pinOrder = (pinOrderRaw !== undefined && !isNaN(pinOrderRaw)) ? pinOrderRaw : undefined;
      if (cols[7] && pinOrder === undefined) {
        console.warn(`[BirthdayPlugin] Invalid pinOrder "${cols[7]}" for "${name}", cleared`);
      }

      // v2.2: parse group from column 9 (index 8)
      const group = cols[8] ? unescapeCell(cols[8]) : undefined;

      entries.push({
        id: generateId(),
        name,
        birthYear,
        month,
        day,
        calendarType,
        notes,
        createdAt: Date.now(),
        pinned,
        pinOrder,
        group,
      });
    }
  }

  return entries;
}

/**
 * Serialize birthday entries into a markdown table string.
 */
function generateBirthdayTable(entries: BirthdayEntry[]): string {
  const lines: string[] = [];
  lines.push('| 名字 | 月份 | 日期 | 历法 | 出生年 | 备注 | 置顶 | 排序 | 分组 |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');

  for (const entry of entries) {
    let typeLabel: string;
    if (entry.calendarType === 'lunar-leap') typeLabel = '闰农历';
    else if (entry.calendarType === 'lunar') typeLabel = '农历';
    else typeLabel = '公历';
    const yearStr = entry.birthYear ? String(entry.birthYear) : '';
    const notes = entry.notes || '';
    const group = entry.group || '';
    lines.push(`| ${escapeCell(entry.name)} | ${entry.month} | ${entry.day} | ${typeLabel} | ${yearStr} | ${escapeCell(notes)} | ${entry.pinned ? 'yes' : ''} | ${entry.pinOrder ?? ''} | ${escapeCell(group)} |`);
  }

  return lines.join('\n');
}

export default class BirthdayPlugin extends Plugin {
  settings: BirthdayPluginSettings;
  private view: BirthdayDashboardView | null = null;
  private notificationState: NotificationState = DEFAULT_NOTIFICATION_STATE;
  private ribbonBadgeEl: HTMLElement | null = null;
  private _cachedEntries: BirthdayEntry[] = [];

  async onload(): Promise<void> {
    await this.loadSettings();

    // Load notification state from data.json
    const savedData = await this.loadData();
    if (savedData?.notificationState) {
      this.notificationState = Object.assign({}, DEFAULT_NOTIFICATION_STATE, savedData.notificationState);
    }

    // Register custom icon
    addIcon('cake', CAKE_ICON);
    addIcon('birthday-list', LIST_ICON);
    addIcon('birthday-grid', GRID_ICON);

    // Register dashboard view (opens in main content area)
    this.registerView(
      VIEW_TYPE_BIRTHDAY,
      (leaf) => {
        this.view = new BirthdayDashboardView(leaf, this);
        return this.view;
      }
    );

    // Add ribbon icon to open dashboard
    const ribbonEl = this.addRibbonIcon('cake', '生日倒计时', () => {
      this.activateView();
    });

    // Create ribbon badge element on the parent container
    if (ribbonEl.parentElement) {
      this.ribbonBadgeEl = ribbonEl.parentElement.createEl('span', {
        cls: 'birthday-ribbon-badge',
        text: '',
      });
      this.ribbonBadgeEl.style.display = 'none';
    }

    // Add settings tab
    this.addSettingTab(new BirthdaySettingTab(this.app, this));

    // Add command to open birthday dashboard
    this.addCommand({
      id: 'open-birthday-view',
      name: '打开生日面板',
      callback: () => this.activateView(),
    });

    // Watch for file changes to refresh the view
    this.registerEvent(
      this.app.vault.on('modify', (file) => {
        if (file.path === this.settings.birthdayFilePath) {
          this.refreshView();
        }
      })
    );

    this.app.workspace.onLayoutReady(async () => {
      this.initView();
      this._cachedEntries = await this.readBirthdaysFromFile();
      this.checkAndNotify();

      // Refresh view every hour to keep countdowns accurate
      this.registerInterval(
        window.setInterval(() => {
          this.refreshView();
        }, 60 * 1000)
      );
    });
  }

  async onunload(): Promise<void> {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_BIRTHDAY);
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    this.refreshView();
  }

  /**
   * Read birthdays from the configured markdown file.
   * Parses the markdown table under ## 生日记录 heading.
   */
  async readBirthdaysFromFile(): Promise<BirthdayEntry[]> {
    const path = this.settings.birthdayFilePath;
    try {
      const file = this.app.vault.getAbstractFileByPath(path);
      if (!(file instanceof TFile)) {
        return [];
      }
      const content = await this.app.vault.read(file);
      return parseBirthdayTable(content);
    } catch (e) {
      console.error('Failed to read birthdays from file:', e);
      return [];
    }
  }

  /**
   * Write birthdays to the configured markdown file.
   * Replaces or creates the table under ## 生日记录 heading.
   */
  async writeBirthdaysToFile(entries: BirthdayEntry[]): Promise<void> {
    // Validate and clean entries before writing
    const cleanEntries = entries.filter((entry) => {
      if (!entry.id || !entry.name || entry.name.trim().length === 0) {
        console.warn('[BirthdayPlugin] Dropping invalid entry during write:', entry);
        return false;
      }
      if (entry.month < 1 || entry.month > 12) {
        console.warn('[BirthdayPlugin] Dropping entry with invalid month:', entry.name, entry.month);
        return false;
      }
      return true;
    });

    const path = this.settings.birthdayFilePath;
    const normalizedPath = normalizePath(path);

    try {
      const newTable = generateBirthdayTable(cleanEntries);

      const existingFile = this.app.vault.getAbstractFileByPath(normalizedPath);

      if (!(existingFile instanceof TFile)) {
        // Create new file with just the table
        const content = `## 生日记录\n\n${newTable}\n`;
        await this.app.vault.create(normalizedPath, content);
        return;
      }

      const content = await this.app.vault.read(existingFile);

      // Find the ## 生日记录 section and replace its table content
      const sectionRegex = /## 生日记录[\s\S]*?(?=\n## |\n*$)/;

      if (sectionRegex.test(content)) {
        const newContent = content.replace(sectionRegex, `## 生日记录\n\n${newTable}`);
        await this.app.vault.modify(existingFile, newContent);
      } else {
        // Append at end
        const newContent = content.trimEnd() + `\n\n## 生日记录\n\n${newTable}\n`;
        await this.app.vault.modify(existingFile, newContent);
      }
    } catch (e) {
      console.error('Failed to write birthdays to file:', e);
      new Notice('写入生日文件失败，请检查文件路径和权限。');
    }
  }

  private async saveNotificationState(): Promise<void> {
    const data = (await this.loadData()) || {};
    data.notificationState = this.notificationState;
    await this.saveData(data);
  }

  async checkAndNotify(entries?: BirthdayEntry[]): Promise<void> {
    const todayEntries: BirthdayEntry[] = [];
    const advanceEntries: { entry: BirthdayEntry; days: number }[] = [];

    const source = entries ?? this._cachedEntries ?? [];
    for (const entry of source) {
      const days = getDaysUntilNextBirthday(entry);
      if (days === null) continue;

      if (days === 0) {
        todayEntries.push(entry);
      } else if (this.settings.notificationAdvanceDays.length > 0) {
        for (const advanceDay of this.settings.notificationAdvanceDays) {
          if (advanceDay > 0 && days <= advanceDay) {
            advanceEntries.push({ entry, days });
            break;
          }
        }
      }
    }

    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    // --- Channel 1: Obsidian Notice ---
    if (todayEntries.length > 0 && this.notificationState.lastNotifiedDate !== todayStr) {
      let noticeMsg: string;
      if (todayEntries.length === 1) {
        noticeMsg = `🎂 今天是${todayEntries[0].name}的生日！`;
      } else {
        const names = todayEntries.map((e) => e.name).join('、');
        noticeMsg = `🎂 今天有${todayEntries.length}位朋友过生日：${names}`;
      }
      new Notice(noticeMsg, 8000);

      // --- Channel 2: OS Notification (desktop only) ---
      if (this.settings.enableOSNotification
          && typeof Notification !== 'undefined') {
        try {
          if (Notification.permission === 'default') {
            await Notification.requestPermission();
          }
          if (Notification.permission === 'granted') {
            const title = '🎂 生日提醒';
            const body = todayEntries.length === 1
              ? `今天是${todayEntries[0].name}的生日！`
              : `今天有${todayEntries.length}位朋友过生日`;
            new Notification(title, { body, silent: false });
          }
        } catch (e) {
          console.debug('[BirthdayPlugin] OS notification not available:', e);
        }
      }

      this.notificationState.lastNotifiedDate = todayStr;
      this.saveNotificationState();
    }

    // --- Channel 3: Advance reminders ---
    for (const { entry, days } of advanceEntries) {
      const lastDays = this.notificationState.lastAdvanceNotified[entry.id];
      if (lastDays === days) continue;

      new Notice(`⏰ 还有${days}天就是${entry.name}的生日了！`, 5000);
      this.notificationState.lastAdvanceNotified[entry.id] = days;
    }
    if (advanceEntries.length > 0) {
      this.saveNotificationState();
    }

    // --- Ribbon badge ---
    this.updateRibbonBadge(todayEntries.length);
  }

  private updateRibbonBadge(todayCount: number): void {
    if (!this.ribbonBadgeEl) return;

    if (this.settings.enableRibbonBadge && todayCount > 0) {
      this.ribbonBadgeEl.setText(String(todayCount));
      this.ribbonBadgeEl.style.display = '';
    } else {
      this.ribbonBadgeEl.style.display = 'none';
    }
  }

  /**
   * Activate the birthday dashboard view in the main content area
   */
  async activateView(): Promise<void> {
    const { workspace } = this.app;

    const existing = workspace.getLeavesOfType(VIEW_TYPE_BIRTHDAY);
    if (existing.length > 0) {
      workspace.revealLeaf(existing[0]);
      const view = existing[0].view;
      if (view instanceof BirthdayDashboardView) {
        await view.refreshData();
        view.render();
      }
      return;
    }

    const leaf = workspace.getLeaf(true);
    if (leaf) {
      await leaf.setViewState({
        type: VIEW_TYPE_BIRTHDAY,
        active: true,
      });
      workspace.revealLeaf(leaf);
    }
  }

  private initView(): void {
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_BIRTHDAY);
    if (leaves.length > 0) {
      const view = leaves[0].view;
      if (view instanceof BirthdayDashboardView) {
        this.view = view;
      }
    }
  }

  private async refreshView(): Promise<void> {
    if (!this.view) {
      this.initView();
    }
    if (this.view) {
      await this.view.onFileChanged();
    }
    this._cachedEntries = await this.readBirthdaysFromFile();
    this.checkAndNotify();
  }
}
