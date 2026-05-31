import { App, Modal, Setting, ButtonComponent, Notice } from 'obsidian';
import type { BirthdayEntry } from './types';
import { generateId } from './utils';
import { renderDatePicker, type DatePickerResult } from './components/DatePicker';

/**
 * Modal for adding/editing a birthday entry.
 * Uses the DatePicker component for date selection instead of manual text inputs.
 */
export class BirthdayEditModal extends Modal {
  private entry?: BirthdayEntry;
  private onSave: (entry: BirthdayEntry) => void;
  private existingGroups: string[];

  private nameEl: HTMLInputElement;
  private birthYearEl: HTMLInputElement;
  private notesEl: HTMLTextAreaElement;
  private datePickerResult: DatePickerResult | null = null;
  private groupEl: HTMLSelectElement;
  private customGroupEl: HTMLInputElement;

  constructor(
    app: App,
    onSave: (entry: BirthdayEntry) => void,
    entry?: BirthdayEntry,
    existingGroups?: string[],
  ) {
    super(app);
    this.entry = entry;
    this.onSave = onSave;
    this.existingGroups = existingGroups || [];
  }

  onOpen(): void {
    const { contentEl } = this;
    const isEdit = !!this.entry;

    this.titleEl.setText(isEdit ? `编辑 ${this.entry!.name} 的生日` : '添加生日记录');

    const formEl = contentEl.createDiv({ cls: 'birthday-modal-form' });

    // Date Picker (replaces month/day/calendarType inputs)
    const pickerContainer = formEl.createDiv({ cls: 'birthday-modal-datepicker' });
    renderDatePicker({
      container: pickerContainer,
      initialMonth: this.entry?.month,
      initialDay: this.entry?.day,
      initialCalendarType: this.entry?.calendarType,
      onChange: (result) => {
        this.datePickerResult = result;
      },
    });

    // Group (dropdown + custom input)
    const groupWrapper = formEl.createDiv({ cls: 'birthday-modal-group-wrapper' });
    groupWrapper.createEl('label', { text: '分组（可选）', cls: 'setting-item-name' });

    const groupRow = groupWrapper.createDiv({ cls: 'birthday-modal-group-row' });
    this.groupEl = groupRow.createEl('select', { cls: 'dropdown' });
    this.groupEl.createEl('option', { text: '无分组', attr: { value: '' } });

    // Add existing groups
    const seen = new Set<string>();
    for (const g of this.existingGroups) {
      if (g && !seen.has(g)) {
        seen.add(g);
        this.groupEl.createEl('option', { text: g, attr: { value: g } });
      }
    }
    this.groupEl.createEl('option', { text: '+ 自定义...', attr: { value: '__custom__' } });

    this.customGroupEl = groupRow.createEl('input', {
      cls: 'birthday-modal-custom-group',
      attr: { type: 'text', placeholder: '输入自定义分组' },
    });
    this.customGroupEl.style.display = 'none';

    // Set initial value
    const currentGroup = this.entry?.group || '';
    if (currentGroup && !seen.has(currentGroup)) {
      // Current group not in existing list, add it before "__custom__"
      const opt = this.groupEl.createEl('option', { text: currentGroup, attr: { value: currentGroup } });
      this.groupEl.insertBefore(opt, this.groupEl.lastElementChild);
    }
    this.groupEl.value = currentGroup || '';

    this.groupEl.addEventListener('change', () => {
      if (this.groupEl.value === '__custom__') {
        this.customGroupEl.style.display = '';
        this.customGroupEl.focus();
      } else {
        this.customGroupEl.style.display = 'none';
      }
    });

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
    const birthYear = this.birthYearEl.value ? parseInt(this.birthYearEl.value) : undefined;
    const notes = this.notesEl.value.trim();

    if (!name) {
      new Notice('请输入名字');
      return;
    }

    if (!this.datePickerResult) {
      new Notice('请选择生日日期');
      return;
    }

    if (birthYear !== undefined && (isNaN(birthYear) || birthYear < 1900 || birthYear > new Date().getFullYear())) {
      new Notice('出生年份不合法');
      return;
    }

    // Read group: use custom input if visible, otherwise dropdown value
    let group = '';
    if (this.groupEl.value === '__custom__') {
      group = this.customGroupEl.value.trim();
    } else {
      group = this.groupEl.value;
    }

    const entry: BirthdayEntry = {
      id: this.entry?.id ?? generateId(),
      name,
      birthYear,
      month: this.datePickerResult.month,
      day: this.datePickerResult.day,
      calendarType: this.datePickerResult.calendarType,
      notes,
      createdAt: this.entry?.createdAt ?? Date.now(),
      pinned: this.entry?.pinned,
      pinOrder: this.entry?.pinOrder,
      group: group || undefined,
    };

    this.onSave(entry);
    this.close();
  }

  onClose(): void {
    const { contentEl } = this;
    contentEl.empty();
  }
}
