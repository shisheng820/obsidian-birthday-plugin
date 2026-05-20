import { App, Modal, Setting, ButtonComponent, Notice } from 'obsidian';
import type { BirthdayEntry } from './types';
import { CALENDAR_TYPE_OPTIONS } from './types';
import { generateId } from './utils';

/**
 * Modal for adding/editing a birthday entry
 */
export class BirthdayEditModal extends Modal {
  private entry?: BirthdayEntry;
  private onSave: (entry: BirthdayEntry) => void;

  private nameEl: HTMLInputElement;
  private birthYearEl: HTMLInputElement;
  private monthEl: HTMLInputElement;
  private dayEl: HTMLInputElement;
  private calendarTypeEl: HTMLSelectElement;
  private notesEl: HTMLTextAreaElement;

  constructor(
    app: App,
    onSave: (entry: BirthdayEntry) => void,
    entry?: BirthdayEntry
  ) {
    super(app);
    this.entry = entry;
    this.onSave = onSave;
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

    this.onSave(entry);
    this.close();
  }

  onClose(): void {
    const { contentEl } = this;
    contentEl.empty();
  }
}
