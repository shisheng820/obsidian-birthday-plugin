import { App, PluginSettingTab, Setting, normalizePath } from 'obsidian';
import type BirthdayPlugin from './main';

/**
 * Settings tab - only configures the birthday file path
 */
export class BirthdaySettingTab extends PluginSettingTab {
  private plugin: BirthdayPlugin;

  constructor(app: App, plugin: BirthdayPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h2', { text: '🎂 生日追踪设置' });
    containerEl.createEl('p', {
      text: '配置生日数据的存储文件路径。支持 Markdown 格式，数据保存在文件开头的 YAML frontmatter 中。',
      cls: 'birthday-settings-desc',
    });

    new Setting(containerEl)
      .setName('生日记录文件')
      .setDesc('相对于库根目录的路径，默认为 "生日.md"')
      .addText((text) => {
        text
          .setPlaceholder('生日.md')
          .setValue(this.plugin.settings.birthdayFilePath)
          .onChange(async (value) => {
            const path = value.trim() || '生日.md';
            this.plugin.settings.birthdayFilePath = normalizePath(path);
            await this.plugin.saveSettings();
          });
      });

    containerEl.createEl('hr');

    containerEl.createEl('p', {
      text: '💡 在左侧丝带栏点击 🎂 图标打开生日面板，或通过命令面板搜索 "生日"',
      cls: 'birthday-settings-hint',
    });
  }
}
