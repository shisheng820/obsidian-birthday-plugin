import { Plugin, Notice, addIcon } from 'obsidian';
import { DEFAULT_SETTINGS, VIEW_TYPE_BIRTHDAY } from './types';
import type { BirthdayPluginSettings, BirthdayEntry } from './types';
import { BirthdaySettingTab } from './settings';
import { BirthdayView } from './views';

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

export default class BirthdayPlugin extends Plugin {
  settings: BirthdayPluginSettings;
  private view: BirthdayView | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();

    // Register custom icon
    addIcon('cake', CAKE_ICON);

    // Register sidebar view
    this.registerView(
      VIEW_TYPE_BIRTHDAY,
      (leaf) => {
        this.view = new BirthdayView(leaf, this.settings);
        return this.view;
      }
    );

    // Add ribbon icon to open sidebar
    this.addRibbonIcon('cake', '生日倒计时', () => {
      this.activateView();
    });

    // Add settings tab
    this.addSettingTab(new BirthdaySettingTab(this.app, this));

    // Add command to open birthday view
    this.addCommand({
      id: 'open-birthday-view',
      name: '打开生日倒计时面板',
      callback: () => this.activateView(),
    });

    // Register event for data changes - refresh view
    this.registerEvent(
      this.app.vault.on('modify', () => {
        // No-op, but keeps the event system working
      })
    );

    // Register settings change to update view
    this.app.metadataCache.on('resolved', () => {});

    // Activate view if it was previously open
    this.app.workspace.onLayoutReady(() => {
      this.initView();

      // Refresh view every hour to keep countdowns accurate
      this.registerInterval(
        window.setInterval(() => {
          this.refreshView();
        }, 60 * 60 * 1000) // Every hour
      );
    });

    // Also refresh when workspace changes
    this.registerEvent(
      this.app.workspace.on('layout-change', () => {
        this.refreshView();
      })
    );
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
   * Add a new birthday entry
   */
  addBirthday(entry: BirthdayEntry): void {
    this.settings.birthdays.push(entry);
    this.saveSettings();
    new Notice(`已添加 ${entry.name} 的生日记录 🎉`);
  }

  /**
   * Update an existing birthday entry
   */
  updateBirthday(updated: BirthdayEntry): void {
    const index = this.settings.birthdays.findIndex((e) => e.id === updated.id);
    if (index !== -1) {
      this.settings.birthdays[index] = updated;
      this.saveSettings();
      new Notice(`已更新 ${updated.name} 的生日记录 ✅`);
    }
  }

  /**
   * Remove a birthday entry by ID
   */
  removeBirthday(id: string): void {
    const entry = this.settings.birthdays.find((e) => e.id === id);
    this.settings.birthdays = this.settings.birthdays.filter((e) => e.id !== id);
    this.saveSettings();
    if (entry) {
      new Notice(`已删除 ${entry.name} 的生日记录 🗑️`);
    }
  }

  /**
   * Activate the birthday sidebar view
   */
  async activateView(): Promise<void> {
    const { workspace } = this.app;

    // Check if view is already open
    const existing = workspace.getLeavesOfType(VIEW_TYPE_BIRTHDAY);
    if (existing.length > 0) {
      workspace.revealLeaf(existing[0]);
      return;
    }

    // Create new leaf in right sidebar
    const leaf = workspace.getRightLeaf(false);
    if (leaf) {
      await leaf.setViewState({
        type: VIEW_TYPE_BIRTHDAY,
        active: true,
      });
      workspace.revealLeaf(leaf);
    }
  }

  /**
   * Initialize the view if it exists
   */
  private initView(): void {
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_BIRTHDAY);
    if (leaves.length > 0) {
      const view = leaves[0].view;
      if (view instanceof BirthdayView) {
        this.view = view;
        this.view.updateSettings(this.settings);
      }
    }
  }

  /**
   * Refresh the view with current settings
   */
  private refreshView(): void {
    if (this.view) {
      this.view.updateSettings(this.settings);
    } else {
      // Try to find existing view
      this.initView();
    }
  }
}
