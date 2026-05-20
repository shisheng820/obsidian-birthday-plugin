import { Plugin, Notice, addIcon, TFile, parseYaml, stringifyYaml, normalizePath } from 'obsidian';
import { DEFAULT_SETTINGS, VIEW_TYPE_BIRTHDAY } from './types';
import type { BirthdayPluginSettings, BirthdayEntry } from './types';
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

export default class BirthdayPlugin extends Plugin {
  settings: BirthdayPluginSettings;
  private view: BirthdayDashboardView | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();

    // Register custom icon
    addIcon('cake', CAKE_ICON);

    // Register dashboard view (opens in main content area)
    this.registerView(
      VIEW_TYPE_BIRTHDAY,
      (leaf) => {
        this.view = new BirthdayDashboardView(leaf, this);
        return this.view;
      }
    );

    // Add ribbon icon to open dashboard
    this.addRibbonIcon('cake', '生日倒计时', () => {
      this.activateView();
    });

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

    // Watch for metadata cache resolve (file fully loaded)
    this.registerEvent(
      this.app.metadataCache.on('resolved', () => {
        // Triggered when all files have been indexed
      })
    );

    // Activate view if it was previously open
    this.app.workspace.onLayoutReady(() => {
      this.initView();

      // Refresh view every hour to keep countdowns accurate
      this.registerInterval(
        window.setInterval(() => {
          this.refreshView();
        }, 60 * 60 * 1000)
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
   * Read birthdays from the configured markdown file
   */
  async readBirthdaysFromFile(): Promise<BirthdayEntry[]> {
    const path = this.settings.birthdayFilePath;
    try {
      const file = this.app.vault.getAbstractFileByPath(path);
      if (!(file instanceof TFile)) {
        return [];
      }

      const content = await this.app.vault.read(file);

      // Extract YAML frontmatter
      const frontmatterMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (!frontmatterMatch) {
        return [];
      }

      const yamlStr = frontmatterMatch[1];
      const parsed = parseYaml(yamlStr);
      return parsed?.birthdays ?? [];
    } catch (e) {
      console.error('Failed to read birthdays from file:', e);
      return [];
    }
  }

  /**
   * Write birthdays to the configured markdown file
   */
  async writeBirthdaysToFile(entries: BirthdayEntry[]): Promise<void> {
    const path = this.settings.birthdayFilePath;
    const normalizedPath = normalizePath(path);

    try {
      const existingFile = this.app.vault.getAbstractFileByPath(normalizedPath);
      let body = '';

      if (existingFile instanceof TFile) {
        const content = await this.app.vault.read(existingFile);
        // Extract body after frontmatter
        const bodyMatch = content.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, '');
        if (bodyMatch !== content) {
          body = bodyMatch;
        } else {
          body = content;
        }
      }

      const yamlObj = { birthdays: entries };
      const yamlStr = stringifyYaml(yamlObj);
      const newContent = `---\n${yamlStr}---\n\n${body}`;

      if (existingFile instanceof TFile) {
        await this.app.vault.modify(existingFile, newContent);
      } else {
        // Create the file (and parent folders if needed)
        await this.app.vault.create(normalizedPath, newContent);
      }
    } catch (e) {
      console.error('Failed to write birthdays to file:', e);
      new Notice('写入生日文件失败，请检查文件路径和权限。');
    }
  }

  /**
   * Activate the birthday dashboard view in the main content area
   */
  async activateView(): Promise<void> {
    const { workspace } = this.app;

    // Check if view is already open
    const existing = workspace.getLeavesOfType(VIEW_TYPE_BIRTHDAY);
    if (existing.length > 0) {
      workspace.revealLeaf(existing[0]);
      // Refresh data in case it changed
      const view = existing[0].view;
      if (view instanceof BirthdayDashboardView) {
        await view.refreshData();
        view.render();
      }
      return;
    }

    // Create new leaf in the main content area
    const leaf = workspace.getLeaf(true);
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
      if (view instanceof BirthdayDashboardView) {
        this.view = view;
      }
    }
  }

  /**
   * Refresh the view with current data
   */
  private async refreshView(): Promise<void> {
    if (this.view) {
      await this.view.onFileChanged();
    } else {
      this.initView();
      if (this.view) {
        await this.view.onFileChanged();
      }
    }
  }
}
