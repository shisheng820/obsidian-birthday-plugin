import { setIcon, Notice } from 'obsidian';
import type { App } from 'obsidian';
import type { BirthdayEntry } from '../types';
import { getDaysUntilNextBirthday, formatBirthdayDate, getAge, getZodiac, getConstellation, isMilestoneAge } from '../utils';
import { renderGaugeSpeedometer } from './GaugeSpeedometer';
import { BirthdayEditModal } from '../modal';

const SUITS = ['♠', '♥', '♦', '♣'];

interface CardPokerOptions {
  app: App;
  container: HTMLElement;
  entry: BirthdayEntry;
  index: number;
  expandedCardId: string | null;
  onUpdate: (entries: BirthdayEntry[]) => void;
  birthdays: BirthdayEntry[];
}

/**
 * Render a poker-card-style horizontal birthday card.
 * Layout: [left: speedometer gauge] [right: name + date + age + notes]
 * Four corners have suit decorations.
 */
export function renderCardPoker(opts: CardPokerOptions): void {
  const { app, container, entry, index, expandedCardId, onUpdate, birthdays } = opts;
  const days = getDaysUntilNextBirthday(entry);
  const age = getAge(entry);
  const dateStr = formatBirthdayDate(entry);
  const isToday = days === 0;
  const isExpanded = expandedCardId === entry.id;
  const suit = SUITS[index % SUITS.length];

  const card = container.createDiv({
    cls: `birthday-card-poker${isToday ? ' is-today' : ''}${isExpanded ? ' is-expanded' : ''}`,
  });

  // Corner decorations
  card.createEl('span', { cls: 'birthday-card-corner top-left', text: suit });
  card.createEl('span', { cls: 'birthday-card-corner bottom-right', text: suit });

  // Click to expand/collapse
  card.addEventListener('click', () => {
    card.dispatchEvent(new CustomEvent('birthday-card-expand', {
      detail: { entryId: entry.id },
      bubbles: true,
    }));
  });

  // Card inner (flex row)
  const inner = card.createDiv({ cls: 'birthday-card-poker-inner' });

  // Left: speedometer gauge
  const gaugeCol = inner.createDiv({ cls: 'birthday-card-poker-gauge' });
  renderGaugeSpeedometer(gaugeCol, days);

  // Right: info
  const infoCol = inner.createDiv({ cls: 'birthday-card-poker-info' });

  const nameRow = infoCol.createDiv({ cls: 'birthday-card-poker-name-row' });
  if (entry.pinned) {
    const pinSpan = nameRow.createEl('span', { cls: 'birthday-card-pin' });
    setIcon(pinSpan, 'pin');
  }
  nameRow.createEl('span', { text: entry.name, cls: 'birthday-card-poker-name' });

  infoCol.createEl('span', {
    text: dateStr,
    cls: 'birthday-card-poker-date',
  });

  if (age !== null) {
    infoCol.createEl('span', {
      text: `${age}岁`,
      cls: 'birthday-card-poker-age',
    });
  }

  if (entry.notes) {
    infoCol.createEl('span', {
      text: entry.notes,
      cls: 'birthday-card-poker-notes',
    });
  }

  // Expanded details
  if (isExpanded) {
    const details = card.createDiv({ cls: 'birthday-card-details' });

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
