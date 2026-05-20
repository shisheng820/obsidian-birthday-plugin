import { App, Modal, PluginSettingTab, Setting, ButtonComponent, ExtraButtonComponent, Notice } from 'obsidian';
import type BirthdayPlugin from './main';
import type { BirthdayEntry } from './types';
import { CALENDAR_TYPE_OPTIONS, VIEW_TYPE_BIRTHDAY } from './types';
import { formatBirthdayDate, getAge, generateId } from './utils';

/**
 * Modal for adding/editing a birthday entry
 */
class BirthdayEditModal extends Modal {
  private plugin: BirthdayPlugin;
  private entry?: BirthdayEntry;
  private onSubmit: () => void;

  private nameEl: HTMLInputElement;
  private birthYearEl: HTMLInputElement;
  private monthEl: HTMLInputElement;
  private dayEl: HTMLInputElement;
  private calendarTypeEl: HTMLSelectElement;
  private notesEl: HTMLTextAreaElement;

  constructor(
    app: App,
    plugin: BirthdayPlugin,
    onSubmit: () => void,
    entry?: BirthdayEntry
  ) {
    super(app);
    this.plugin = plugin;
    this.entry = entry;
    this.onSubmit = onSubmit;
  }

  onOpen(): void {
    const { contentEl } = this;

    const isEdit = !!this.entry;

    this.titleEl.setText(isEdit ? `编辑 ${this.entry!.name} 的生日` : '添加生日记录');

    const formEl = contentEl.createDiv({ cls: 'birthday-modal-form' });

    // Name
    new Setting(formEl)
      .setName('名字')
      .setDesc('好友的名字')
      .addText((text) => {
        this.nameEl = text.inputEl;
        text.setPlaceholder('请输入名字');
        if (this.entry) text.setValue(this.entry.name);
      });

    // Birth Year (optional)
    new Setting(formEl)
      .setName('出生年份（可选）')
      .setDesc('用于计算年龄')
      .addText((text) => {
        this.birthYearEl = text.inputEl;
        text.setPlaceholder('例如: 1990');
        text.inputEl.type = 'number';
        text.inputEl.min = '1900';
        text.inputEl.max = new Date().getFullYear().toString();
        if (this.entry?.birthYear) text.setValue(String(this.entry.birthYear));
      });

    // Month
    new Setting(formEl)
      .setName('月份')
      .setDesc('1-12')
      .addText((text) => {
        this.monthEl = text.inputEl;
        text.setPlaceholder('例如: 5');
        text.inputEl.type = 'number';
        text.inputEl.min = '1';
        text.inputEl.max = '12';
        if (this.entry) text.setValue(String(this.entry.month));
      });

    // Day
    new Setting(formEl)
      .setName('日期')
      .setDesc('1-31')
      .addText((text) => {
        this.dayEl = text.inputEl;
        text.setPlaceholder('例如: 20');
        text.inputEl.type = 'number';
        text.inputEl.min = '1';
        text.inputEl.max = '31';
        if (this.entry) text.setValue(String(this.entry.day));
      });

    // Calendar Type
    new Setting(formEl)
      .setName('历法类型')
      .setDesc('公历或农历')
      .addDropdown((dropdown) => {
        this.calendarTypeEl = dropdown.selectEl;
        for (const opt of CALENDAR_TYPE_OPTIONS) {
          dropdown.addOption(opt.value, opt.label);
        }
        if (this.entry) dropdown.setValue(this.entry.calendarType);
      });

    // Notes
    new Setting(formEl)
      .setName('备注（可选）')
      .addTextArea((text) => {
        this.notesEl = text.inputEl;
        text.setPlaceholder('备注信息...');
        if (this.entry) text.setValue(this.entry.notes);
      });

    // Buttons
    const btnGroup = formEl.createDiv({ cls: 'birthday-modal-buttons' });

    new ButtonComponent(btnGroup)
      .setButtonText(isEdit ? '保存修改' : '添加')
      .setCta()
      .onClick(() => this.saveEntry());

    new ButtonComponent(btnGroup)
      .setButtonText('取消')
      .onClick(() => this.close());
  }

  private saveEntry(): void {
    const name = this.nameEl.value.trim();
    const month = parseInt(this.monthEl.value);
    const day = parseInt(this.dayEl.value);
    const birthYear = this.birthYearEl.value ? parseInt(this.birthYearEl.value) : undefined;
    const calendarType = this.calendarTypeEl.value as BirthdayEntry['calendarType'];
    const notes = this.notesEl.value.trim();

    // Validation
    if (!name) {
      new Notice('请输入名字');
      return;
    }

    if (isNaN(month) || month < 1 || month > 12) {
      new Notice('月份必须在 1-12 之间');
      return;
    }

    if (isNaN(day) || day < 1 || day > 31) {
      new Notice('日期必须在 1-31 之间');
      return;
    }

    if (birthYear !== undefined && (isNaN(birthYear) || birthYear < 1900 || birthYear > new Date().getFullYear())) {
      new Notice('出生年份不合法');
      return;
    }

    // Validate lunar day range (1-30)
    if (calendarType === 'lunar' && day > 30) {
      new Notice('农历日期最大为 30');
      return;
    }

    const entry: BirthdayEntry = {
      id: this.entry?.id ?? generateId(),
      name,
      birthYear,
      month,
      day,
      calendarType,
      notes,
      createdAt: this.entry?.createdAt ?? Date.now(),
    };

    if (this.entry) {
      this.plugin.updateBirthday(entry);
    } else {
      this.plugin.addBirthday(entry);
    }

    this.onSubmit();
    this.close();
  }

  onClose(): void {
    const { contentEl } = this;
    contentEl.empty();
  }
}

/**
 * Settings tab showing all birthday entries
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

    containerEl.createEl('h2', { text: '🎂 生日追踪' });
    containerEl.createEl('p', {
      text: '管理好友的生日记录，支持公历和农历。',
      cls: 'birthday-settings-desc',
    });

    // Add button
    new Setting(containerEl)
      .setName('添加生日记录')
      .setDesc('记录好友的生日信息')
      .addButton((button) => {
        button
          .setButtonText('+ 添加')
          .setCta()
          .onClick(() => {
            new BirthdayEditModal(this.app, this.plugin, () => this.display()).open();
          });
      });

    // Separator
    containerEl.createEl('hr');

    // Entry list
    const entries = this.plugin.settings.birthdays;

    if (entries.length === 0) {
      containerEl.createEl('p', {
        text: '还没有记录，点击上方按钮添加吧 🎉',
        cls: 'birthday-empty-hint',
      });
      return;
    }

    containerEl.createEl('h3', { text: `共 ${entries.length} 条记录` });

    // Sort by upcoming birthday
    const sorted = [...entries].sort((a, b) => {
      // Show by creation date (newest first)
      return b.createdAt - a.createdAt;
    });

    for (const entry of sorted) {
      const ageStr = getAge(entry);
      const dateStr = formatBirthdayDate(entry);
      const ageDisplay = ageStr !== null ? ` · ${ageStr}` : '';

      const setting = new Setting(containerEl)
        .setName(entry.name)
        .setDesc(`${dateStr}${ageDisplay}${entry.notes ? ` · ${entry.notes}` : ''}`)
        .addExtraButton((button) => {
          button
            .setIcon('pencil')
            .setTooltip('编辑')
            .onClick(() => {
              new BirthdayEditModal(this.app, this.plugin, () => this.display(), entry).open();
            });
        })
        .addExtraButton((button) => {
          button
            .setIcon('trash')
            .setTooltip('删除')
            .onClick(() => {
              this.plugin.removeBirthday(entry.id);
              this.display();
            });
        });
    }
  }
}
