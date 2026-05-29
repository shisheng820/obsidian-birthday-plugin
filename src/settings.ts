import { App, PluginSettingTab, Setting, normalizePath } from 'obsidian';
import type BirthdayPlugin from './main';
import { CARD_STYLE_OPTIONS } from './types';

export class BirthdaySettingTab extends PluginSettingTab {
  private plugin: BirthdayPlugin;

  constructor(app: App, plugin: BirthdayPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h2', { text: '生日追踪设置' });

    // File path setting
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

    // Card style setting
    new Setting(containerEl)
      .setName('卡片样式')
      .setDesc('极简风格：数码管数字 + 进度条。扑克牌风格：半弧速度表 + 花色装饰。')
      .addDropdown((dropdown) => {
        for (const opt of CARD_STYLE_OPTIONS) {
          dropdown.addOption(opt.value, opt.label);
        }
        dropdown.setValue(this.plugin.settings.cardStyle);
        dropdown.onChange(async (value) => {
          this.plugin.settings.cardStyle = value as 'minimal' | 'poker';
          await this.plugin.saveSettings();
        });
      });

    containerEl.createEl('hr');

    containerEl.createEl('p', {
      text: '在左侧丝带栏点击蛋糕图标打开生日面板，或通过命令面板搜索 "生日"',
      cls: 'birthday-settings-hint',
    });
  }
}
