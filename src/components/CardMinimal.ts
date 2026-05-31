import { setIcon, Notice } from 'obsidian';
import type { BirthdayEntry } from '../types';
import { getDaysUntilNextBirthday, formatBirthdayDate, getAge, getYearProgress, getZodiac, getConstellation, isMilestoneAge } from '../utils';
import { renderGaugeOdometer } from './GaugeOdometer';
import type { App } from 'obsidian';
import { BirthdayEditModal } from '../modal';

interface CardMinimalOptions {
  app: App;
  container: HTMLElement;
  entry: BirthdayEntry;
  index: number;
  expandedCardId: string | null;
  onUpdate: (entries: BirthdayEntry[]) => void;
  birthdays: BirthdayEntry[];
}

/**
 * Render a minimal-style horizontal birthday card.
 * Layout: [top: name + date/age] [middle: odometer + progress bar] [bottom: calendar tag]
 */
export function renderCardMinimal(opts: CardMinimalOptions): void {
  const { app, container, entry, index, expandedCardId, onUpdate, birthdays } = opts;
  const days = getDaysUntilNextBirthday(entry);
  const age = getAge(entry);
  const dateStr = formatBirthdayDate(entry);
  const isToday = days === 0;
  const isExpanded = expandedCardId === entry.id;

  const card = container.createDiv({
    cls: `birthday-card-minimal${isToday ? ' is-today' : ''}${isExpanded ? ' is-expanded' : ''}`,
  });

  // Click to expand/collapse
  card.addEventListener('click', () => {
    card.dispatchEvent(new CustomEvent('birthday-card-expand', {
      detail: { entryId: entry.id },
      bubbles: true,
    }));
  });

  // Top section: name + date
  const top = card.createDiv({ cls: 'birthday-card-min-top' });
  const nameRow = top.createDiv({ cls: 'birthday-card-min-name-row' });

  if (entry.pinned) {
    const pinSpan = nameRow.createEl('span', { cls: 'birthday-card-pin' });
    setIcon(pinSpan, 'pin');
  }
  nameRow.createEl('span', { text: entry.name, cls: 'birthday-card-min-name' });

  const dateLine = top.createDiv({ cls: 'birthday-card-min-date' });
  dateLine.setText(`${dateStr}${age !== null ? ` · ${age}岁` : ''}`);

  // Middle section: odometer + progress bar
  const middle = card.createDiv({ cls: 'birthday-card-min-middle' });
  renderGaugeOdometer(middle, days);

  const progressFill = isToday ? 100 : (days !== null ? getYearProgress(days) * 100 : 0);
  const progressClass = isToday ? 'soon' : (days !== null && days <= 7 ? 'soon' : (days !== null && days <= 30 ? 'normal' : 'far'));
  const bar = middle.createDiv({ cls: 'birthday-progress-bar' });
  bar.createDiv({
    cls: `birthday-progress-fill ${progressClass}`,
    attr: { style: `width: ${progressFill}%` },
  });

  // Bottom section: calendar type tag
  const bottom = card.createDiv({ cls: 'birthday-card-min-bottom' });
  const isLunar = entry.calendarType === 'lunar' || entry.calendarType === 'lunar-leap';
  const tagLabel = entry.calendarType === 'lunar-leap' ? '闰农历' : (isLunar ? '农历' : '公历');
  bottom.createEl('span', {
    cls: `birthday-card-tag ${isLunar ? 'lunar' : 'solar'}`,
    text: tagLabel,
  });

  if (entry.notes) {
    bottom.createEl('span', {
      cls: 'birthday-card-min-notes',
      text: entry.notes,
    });
  }

  // Expanded details
  if (isExpanded) {
    const details = card.createDiv({ cls: 'birthday-card-details' });

    if (entry.notes) {
      details.createEl('div', { text: entry.notes, cls: 'birthday-card-notes' });
    }

    const actionRow = details.createDiv({ cls: 'birthday-card-action-row' });

    const editBtn = actionRow.createEl('button', { cls: 'birthday-action-btn edit' });
    setIcon(editBtn, 'pencil');
    editBtn.append(' 编辑');
    editBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const groups = birthdays.map((b) => b.group).filter(Boolean) as string[];
      new BirthdayEditModal(app, (updated) => {
        const idx = birthdays.findIndex((b) => b.id === updated.id);
        if (idx !== -1) {
          birthdays[idx] = updated;
          onUpdate([...birthdays]);
        }
      }, entry, groups).open();
    });

    const pinBtn = actionRow.createEl('button', {
      cls: `birthday-action-btn pin ${entry.pinned ? 'is-pinned' : ''}`,
    });
    setIcon(pinBtn, entry.pinned ? 'pin' : 'pin-off');
    pinBtn.append(entry.pinned ? ' 取消置顶' : ' 置顶');
    pinBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      entry.pinned = entry.pinned ? undefined : true;
      if (!entry.pinned) entry.pinOrder = undefined;
      onUpdate([...birthdays]);
    });

    // Pin order buttons (only when pinned)
    if (entry.pinned) {
      const upBtn = actionRow.createEl('button', { cls: 'birthday-action-btn' });
      setIcon(upBtn, 'arrow-up');
      upBtn.append(' 上移');
      upBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const pinned = birthdays.filter((b) => b.pinned);
        const maxOrder = Math.max(0, ...pinned.map((b) => b.pinOrder ?? 0));
        entry.pinOrder = maxOrder + 1;
        onUpdate([...birthdays]);
      });

      const downBtn = actionRow.createEl('button', { cls: 'birthday-action-btn' });
      setIcon(downBtn, 'arrow-down');
      downBtn.append(' 下移');
      downBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const pinned = birthdays.filter((b) => b.pinned);
        const minOrder = Math.min(0, ...pinned.map((b) => b.pinOrder ?? 0));
        entry.pinOrder = minOrder - 1;
        onUpdate([...birthdays]);
      });
    }

    const delBtn = actionRow.createEl('button', { cls: 'birthday-action-btn delete' });
    setIcon(delBtn, 'trash-2');
    delBtn.append(' 删除');
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const filtered = birthdays.filter((b) => b.id !== entry.id);
      onUpdate(filtered);
      new Notice(`已删除 ${entry.name} 的生日记录`);
    });

    // Zodiac and constellation
    const zodiac = getZodiac(entry);
    if (zodiac) {
      const zodiacEl = details.createDiv({ cls: 'birthday-card-zodiac' });
      zodiacEl.setText(zodiac);
    }

    const constellation = getConstellation(entry);
    if (constellation) {
      const consEl = details.createDiv({ cls: 'birthday-card-constellation' });
      consEl.setText(constellation);
    }
  }

  // Milestone badge
  const milestone = isMilestoneAge(entry);
  if (milestone !== null) {
    const badge = card.createDiv({ cls: 'birthday-card-milestone' });
    badge.setText(`🎯 ${milestone}岁`);
  }
}
