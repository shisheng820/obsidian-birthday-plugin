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

    containerEl.createEl('h3', { text: '通知设置' });

    new Setting(containerEl)
      .setName('系统原生通知')
      .setDesc('有人生日时发送系统通知（仅桌面端）')
      .addToggle((toggle) => {
        toggle
          .setValue(this.plugin.settings.enableOSNotification)
          .onChange(async (value) => {
            this.plugin.settings.enableOSNotification = value;
            await this.plugin.saveSettings();
          });
      });

    // Advance notification days (custom checkbox group)
    const advanceDaysSetting = new Setting(containerEl)
      .setName('提前提醒天数')
      .setDesc('在生日前 N 天发送提醒，可多选。留空则不提醒。');

    const advanceDaysContainer = advanceDaysSetting.settingEl.createDiv({ cls: 'birthday-setting-checkboxes' });
    const advanceOptions = [
      { value: 0, label: '当天' },
      { value: 1, label: '1天前' },
      { value: 3, label: '3天前' },
      { value: 7, label: '7天前' },
    ];

    for (const opt of advanceOptions) {
      const label = advanceDaysContainer.createEl('label', { cls: 'birthday-setting-checkbox-label' });
      const checkbox = label.createEl('input', { attr: { type: 'checkbox', value: String(opt.value) } });
      checkbox.checked = this.plugin.settings.notificationAdvanceDays.includes(opt.value);
      checkbox.addEventListener('change', async () => {
        if (checkbox.checked) {
          this.plugin.settings.notificationAdvanceDays.push(opt.value);
        } else {
          this.plugin.settings.notificationAdvanceDays =
            this.plugin.settings.notificationAdvanceDays.filter((d) => d !== opt.value);
        }
        await this.plugin.saveSettings();
      });
      label.append(opt.label);
    }

    new Setting(containerEl)
      .setName('Ribbon 图标角标')
      .setDesc('左侧丝带蛋糕图标上显示今日生日人数红点')
      .addToggle((toggle) => {
        toggle
          .setValue(this.plugin.settings.enableRibbonBadge)
          .onChange(async (value) => {
            this.plugin.settings.enableRibbonBadge = value;
            await this.plugin.saveSettings();
          });
      });

    containerEl.createEl('h3', { text: '显示设置' });

    new Setting(containerEl)
      .setName('生日庆祝特效')
      .setDesc('今日生日卡片显示彩带飘落动画')
      .addToggle((toggle) => {
        toggle
          .setValue(this.plugin.settings.celebrationEffects)
          .onChange(async (value) => {
            this.plugin.settings.celebrationEffects = value;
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
