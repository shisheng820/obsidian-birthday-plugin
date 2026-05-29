# Birthday UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the Obsidian birthday plugin with poker-card-shaped horizontal cards, odometer/speedometer countdown gauges, a full date picker with Gregorian/Lunar support, and a stats summary bar.

**Architecture:** The plugin is refactored from a monolithic `views.ts` into focused component files under `src/components/`. Each component is a plain class that takes an `HTMLElement` container and renders into it. The `views.ts` orchestrates these components. The `DatePicker` replaces the manual month/day inputs in `BirthdayEditModal`.

**Tech Stack:** TypeScript, Obsidian API (`setIcon`, `Modal`, `Setting`), `lunar` npm package (already installed), SVG for gauges, CSS Grid for calendar. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-05-29-birthday-ui-redesign.md`

**Mockup:** `.mockup/index.html` — visual reference for all components

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `src/types.ts` | Modify | Add `cardStyle` setting, `lunar-leap` calendar type, `CARD_STYLE_OPTIONS` |
| `src/utils.ts` | Modify | Add lunar day/month formatting, `getWeekdayName`, `getSolarTerm` |
| `src/components/StatsBar.ts` | Create | Stats summary chips (total / today / within 30 days) |
| `src/components/GaugeOdometer.ts` | Create | 3-digit odometer countdown for minimal cards |
| `src/components/CardMinimal.ts` | Create | Minimal-style horizontal card with odometer + progress bar |
| `src/components/GaugeSpeedometer.ts` | Create | 270° arc speedometer SVG for poker cards |
| `src/components/CardPoker.ts` | Create | Poker-card-style horizontal card with speedometer + suit corners |
| `src/components/DatePicker.ts` | Create | Full date picker with Gregorian/Lunar modes, leap month, keyboard input |
| `src/modal.ts` | Modify | Replace month/day Setting inputs with DatePicker component |
| `src/views.ts` | Modify | Use new card components, StatsBar, card style from settings |
| `src/settings.ts` | Modify | Add card style dropdown |
| `src/main.ts` | Modify | Change refresh interval from hourly to every minute |
| `styles.css` | Modify | Replace all styles with new component styles |

---

### Task 1: Extend types.ts

**Files:**
- Modify: `src/types.ts`

- [ ] **Step 1: Add `lunar-leap` to calendarType and `cardStyle` to settings**

Replace the entire contents of `src/types.ts` with:

```typescript
export interface BirthdayEntry {
  id: string;
  name: string;
  birthYear?: number;
  month: number;
  day: number;
  calendarType: 'gregorian' | 'lunar' | 'lunar-leap';
  notes: string;
  createdAt: number;
  pinned?: boolean;
}

export interface BirthdayPluginSettings {
  birthdayFilePath: string;
  viewMode: 'list' | 'card';
  cardStyle: 'minimal' | 'poker';
}

export const DEFAULT_SETTINGS: BirthdayPluginSettings = {
  birthdayFilePath: '生日.md',
  viewMode: 'card',
  cardStyle: 'minimal',
};

export const VIEW_TYPE_BIRTHDAY = 'birthday-dashboard';

export const CALENDAR_TYPE_OPTIONS: { value: BirthdayEntry['calendarType']; label: string }[] = [
  { value: 'gregorian', label: '公历' },
  { value: 'lunar', label: '农历' },
  { value: 'lunar-leap', label: '闰农历' },
];

export const CARD_STYLE_OPTIONS: { value: BirthdayPluginSettings['cardStyle']; label: string }[] = [
  { value: 'minimal', label: '极简风格' },
  { value: 'poker', label: '扑克牌风格' },
];
```

- [ ] **Step 2: Verify the build compiles**

Run: `cd F:/code/obsidian-birthday-plugin && npm run build`
Expected: Build succeeds. The `lunar-leap` value is backward-compatible since `main.ts` parsing logic only checks for `includes('农历')`.

- [ ] **Step 3: Commit**

```bash
git add src/types.ts
git commit -m "feat: extend types with lunar-leap calendar and cardStyle setting"
```

---

### Task 2: Extend utils.ts with lunar formatting helpers

**Files:**
- Modify: `src/utils.ts`

- [ ] **Step 1: Add lunar day/month name arrays and helper functions**

Append the following to the end of `src/utils.ts` (after the existing `getCountdownLabel` function):

```typescript
/**
 * Lunar month names: 正月, 二月, ..., 腊月
 */
export const LUNAR_MONTH_NAMES = [
  '正月', '二月', '三月', '四月', '五月', '六月',
  '七月', '八月', '九月', '十月', '冬月', '腊月',
];

/**
 * Lunar day names: 初一, 初二, ..., 三十
 */
export const LUNAR_DAY_NAMES = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
];

/**
 * Get the Chinese name for a lunar month (1-12).
 */
export function getLunarMonthName(month: number, isLeap?: boolean): string {
  const name = LUNAR_MONTH_NAMES[month - 1] || `${month}月`;
  return isLeap ? `闰${name}` : name;
}

/**
 * Get the Chinese name for a lunar day (1-30).
 */
export function getLunarDayName(day: number): string {
  return LUNAR_DAY_NAMES[day - 1] || `${day}`;
}

/**
 * Weekday names in Chinese.
 */
export const WEEKDAY_NAMES = ['日', '一', '二', '三', '四', '五', '六'];

/**
 * Get Chinese weekday name from a Date.
 */
export function getWeekdayName(date: Date): string {
  return `星期${WEEKDAY_NAMES[date.getDay()]}`;
}

/**
 * Days in a Gregorian month (1-indexed month).
 */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/**
 * Get the day-of-year progress (0-1). Used for progress bar fill.
 */
export function getYearProgress(days: number): number {
  return Math.max(0, Math.min(1, 1 - days / 365));
}
```

- [ ] **Step 2: Verify build**

Run: `cd F:/code/obsidian-birthday-plugin && npm run build`
Expected: Build succeeds (new exports are unused so far, that's fine).

- [ ] **Step 3: Commit**

```bash
git add src/utils.ts
git commit -m "feat: add lunar formatting helpers and weekday/day-in-month utils"
```

---

### Task 3: Create StatsBar component

**Files:**
- Create: `src/components/StatsBar.ts`

- [ ] **Step 1: Create the StatsBar component**

Create `src/components/StatsBar.ts`:

```typescript
import { setIcon } from 'obsidian';
import type { BirthdayEntry } from '../types';
import { getDaysUntilNextBirthday } from '../utils';

/**
 * Renders a stats summary bar showing total count, today's birthdays, and upcoming within 30 days.
 */
export function renderStatsBar(container: HTMLElement, birthdays: BirthdayEntry[]): void {
  const bar = container.createDiv({ cls: 'birthday-stats-bar' });

  let todayCount = 0;
  let within30Count = 0;

  for (const entry of birthdays) {
    const days = getDaysUntilNextBirthday(entry);
    if (days === 0) todayCount++;
    else if (days !== null && days <= 30) within30Count++;
  }

  // Total chip
  const totalChip = bar.createDiv({ cls: 'birthday-stats-chip' });
  const totalNum = totalChip.createEl('span', { cls: 'birthday-stats-num', text: String(birthdays.length) });
  totalChip.createEl('span', { cls: 'birthday-stats-label', text: '总记录' });

  // Today chip
  const todayChip = bar.createDiv({ cls: 'birthday-stats-chip' });
  if (todayCount > 0) {
    const todayDot = todayChip.createEl('span', { cls: 'birthday-stats-dot' });
    todayChip.createEl('span', {
      cls: 'birthday-stats-num birthday-stats-today',
      text: String(todayCount),
    });
  } else {
    todayChip.createEl('span', { cls: 'birthday-stats-num', text: '0' });
  }
  todayChip.createEl('span', { cls: 'birthday-stats-label', text: '今日生日' });

  // Within 30 days chip
  const soonChip = bar.createDiv({ cls: 'birthday-stats-chip' });
  soonChip.createEl('span', {
    cls: 'birthday-stats-num birthday-stats-soon',
    text: String(within30Count),
  });
  soonChip.createEl('span', { cls: 'birthday-stats-label', text: '30天内' });
}
```

- [ ] **Step 2: Verify build**

Run: `cd F:/code/obsidian-birthday-plugin && npm run build`
Expected: Build succeeds. The component is not yet imported anywhere.

- [ ] **Step 3: Commit**

```bash
git add src/components/StatsBar.ts
git commit -m "feat: add StatsBar component for dashboard summary"
```

---

### Task 4: Create GaugeOdometer component

**Files:**
- Create: `src/components/GaugeOdometer.ts`

- [ ] **Step 1: Create the GaugeOdometer component**

Create `src/components/GaugeOdometer.ts`:

```typescript
/**
 * Renders a 3-digit odometer-style countdown display.
 * Used in the minimal card style.
 *
 * @param container - Parent element to render into
 * @param days - Number of days until birthday (0 = today, null = invalid)
 */
export function renderGaugeOdometer(container: HTMLElement, days: number | null): void {
  const wrapper = container.createDiv({ cls: 'birthday-odo' });

  if (days === null) {
    // Invalid date
    const digitRow = wrapper.createDiv({ cls: 'birthday-odo-digits' });
    for (let i = 0; i < 3; i++) {
      digitRow.createDiv({ cls: 'birthday-odo-digit', text: '?' });
    }
    wrapper.createDiv({ cls: 'birthday-odo-label', text: '日期无效' });
    return;
  }

  const isToday = days === 0;
  const digitRow = wrapper.createDiv({ cls: 'birthday-odo-digits' });

  // Pad to 3 digits
  const digits = String(days).padStart(3, '0');
  for (const ch of digits) {
    const digitEl = digitRow.createDiv({
      cls: `birthday-odo-digit${isToday ? ' birthday-odo-today' : ''}`,
      text: ch,
    });
  }

  const label = wrapper.createDiv({
    cls: `birthday-odo-label${isToday ? ' birthday-odo-label-today' : ''}`,
  });

  if (isToday) {
    const iconSpan = label.createEl('span');
    setIcon(iconSpan, 'cake');
    label.append(' 今天！');
  } else {
    label.setText('天后');
  }
}

// Need to import setIcon
import { setIcon } from 'obsidian';
```

Wait — the import should be at the top. Let me fix:

```typescript
import { setIcon } from 'obsidian';

/**
 * Renders a 3-digit odometer-style countdown display.
 * Used in the minimal card style.
 *
 * @param container - Parent element to render into
 * @param days - Number of days until birthday (0 = today, null = invalid)
 */
export function renderGaugeOdometer(container: HTMLElement, days: number | null): void {
  const wrapper = container.createDiv({ cls: 'birthday-odo' });

  if (days === null) {
    const digitRow = wrapper.createDiv({ cls: 'birthday-odo-digits' });
    for (let i = 0; i < 3; i++) {
      digitRow.createDiv({ cls: 'birthday-odo-digit', text: '?' });
    }
    wrapper.createDiv({ cls: 'birthday-odo-label', text: '日期无效' });
    return;
  }

  const isToday = days === 0;
  const digitRow = wrapper.createDiv({ cls: 'birthday-odo-digits' });

  const digits = String(days).padStart(3, '0');
  for (const ch of digits) {
    digitRow.createDiv({
      cls: `birthday-odo-digit${isToday ? ' birthday-odo-today' : ''}`,
      text: ch,
    });
  }

  const label = wrapper.createDiv({
    cls: `birthday-odo-label${isToday ? ' birthday-odo-label-today' : ''}`,
  });

  if (isToday) {
    const iconSpan = label.createEl('span');
    setIcon(iconSpan, 'cake');
    label.append(' 今天！');
  } else {
    label.setText('天后');
  }
}
```

- [ ] **Step 2: Verify build**

Run: `cd F:/code/obsidian-birthday-plugin && npm run build`
Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add src/components/GaugeOdometer.ts
git commit -m "feat: add GaugeOdometer component for minimal card countdown"
```

---

### Task 5: Create CardMinimal component

**Files:**
- Create: `src/components/CardMinimal.ts`

- [ ] **Step 1: Create the CardMinimal component**

Create `src/components/CardMinimal.ts`:

```typescript
import { setIcon, Notice } from 'obsidian';
import type { BirthdayEntry } from '../types';
import { getDaysUntilNextBirthday, formatBirthdayDate, getAge, getYearProgress } from '../utils';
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
    // Dispatch a custom event so the parent view can handle expand logic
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
      new BirthdayEditModal(app, (updated) => {
        const idx = birthdays.findIndex((b) => b.id === updated.id);
        if (idx !== -1) {
          birthdays[idx] = updated;
          onUpdate([...birthdays]);
        }
      }, entry).open();
    });

    const pinBtn = actionRow.createEl('button', {
      cls: `birthday-action-btn pin ${entry.pinned ? 'is-pinned' : ''}`,
    });
    setIcon(pinBtn, entry.pinned ? 'pin' : 'pin-off');
    pinBtn.append(entry.pinned ? ' 取消置顶' : ' 置顶');
    pinBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      entry.pinned = entry.pinned ? undefined : true;
      onUpdate([...birthdays]);
    });

    const delBtn = actionRow.createEl('button', { cls: 'birthday-action-btn delete' });
    setIcon(delBtn, 'trash-2');
    delBtn.append(' 删除');
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const filtered = birthdays.filter((b) => b.id !== entry.id);
      onUpdate(filtered);
      new Notice(`已删除 ${entry.name} 的生日记录`);
    });
  }
}
```

- [ ] **Step 2: Verify build**

Run: `cd F:/code/obsidian-birthday-plugin && npm run build`
Expected: Build succeeds. Some imports are unused for now (like `BirthdayEditModal` circular ref — if this causes issues, we'll defer the modal import to Task 11).

- [ ] **Step 3: Commit**

```bash
git add src/components/CardMinimal.ts
git commit -m "feat: add CardMinimal component with odometer and progress bar"
```

---

### Task 6: Create GaugeSpeedometer component

**Files:**
- Create: `src/components/GaugeSpeedometer.ts`

- [ ] **Step 1: Create the GaugeSpeedometer SVG component**

Create `src/components/GaugeSpeedometer.ts`:

```typescript
/**
 * SVG constants for the 270° arc speedometer gauge.
 */
const SIZE = 100;
const CENTER = SIZE / 2;
const RADIUS = 38;
const STROKE = 5;

/**
 * Arc path for 270° speedometer (from bottom-left to bottom-right, sweeping clockwise).
 * Start angle: 135° (bottom-left), End angle: 405° (= 45°, bottom-right)
 * Total sweep: 270°
 */
function arcPath(cx: number, cy: number, r: number): string {
  // Start at 135° (bottom-left)
  const startAngle = (135 * Math.PI) / 180;
  // End at 405° (bottom-right, same as 45°)
  const endAngle = (405 * Math.PI) / 180;

  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(endAngle);
  const y2 = cy + r * Math.sin(endAngle);

  // large-arc-flag = 1 because we sweep 270° (> 180°)
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 1 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/**
 * Total arc length for 270° with given radius.
 */
function arcLength(r: number): number {
  return (270 / 360) * 2 * Math.PI * r;
}

/**
 * Renders a 270° arc speedometer gauge SVG.
 * Used in the poker card style.
 *
 * @param container - Parent element to render into
 * @param days - Number of days until birthday (0 = today, null = invalid)
 */
export function renderGaugeSpeedometer(container: HTMLElement, days: number | null): void {
  const wrapper = container.createDiv({ cls: 'birthday-gauge' });

  const totalLen = arcLength(RADIUS);
  const pathD = arcPath(CENTER, CENTER, RADIUS);

  let displayText: string;
  let subText: string;
  let arcColor: string;
  let fillRatio: number;

  if (days === null) {
    displayText = '?';
    subText = '无效';
    arcColor = 'var(--text-muted)';
    fillRatio = 0;
  } else if (days === 0) {
    displayText = '';
    subText = '';
    arcColor = 'var(--color-red)';
    fillRatio = 1;
  } else {
    displayText = String(days);
    subText = '天';
    arcColor = days <= 7 ? 'var(--color-orange)' : 'var(--interactive-accent)';
    fillRatio = Math.max(0, Math.min(1, 1 - days / 365));
  }

  const offset = totalLen * (1 - fillRatio);
  const isToday = days === 0;

  const gradientId = `bd-gauge-grad-${Math.random().toString(36).substring(2, 8)}`;

  wrapper.innerHTML = `
    <svg width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${gradientId}" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="var(--interactive-accent)"/>
          <stop offset="100%" stop-color="#ff6b9d"/>
        </linearGradient>
      </defs>
      <!-- Background arc -->
      <path d="${pathD}" fill="none" stroke="var(--background-modifier-border)" stroke-width="${STROKE}" stroke-linecap="round"/>
      <!-- Progress arc -->
      <path d="${pathD}" fill="none" stroke="${isToday ? 'var(--color-red)' : `url(#${gradientId})`}" stroke-width="${isToday ? 6 : STROKE}"
        stroke-linecap="round" stroke-dasharray="${totalLen.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"/>
      <!-- Tick marks -->
      <circle cx="${CENTER}" cy="${CENTER}" r="${RADIUS - 7}" fill="none" stroke="var(--background-modifier-border)" stroke-width="0.5" stroke-dasharray="1.5 8" opacity="0.5"/>
      <!-- Center glow -->
      <circle cx="${CENTER}" cy="${CENTER - 5}" r="18" fill="var(--interactive-accent)" opacity="0.04"/>
      ${isToday ? `
        <!-- Today: cake icon + HAPPY BIRTHDAY -->
        <text x="${CENTER}" y="${CENTER - 6}" text-anchor="middle" dominant-baseline="central" fill="var(--color-red)" font-size="16" font-weight="700">★</text>
        <text x="${CENTER}" y="${CENTER + 10}" text-anchor="middle" dominant-baseline="central" fill="var(--color-red)" font-size="9" font-weight="600">今天!</text>
      ` : `
        <!-- Normal: number + unit -->
        <text x="${CENTER}" y="${CENTER - 6}" text-anchor="middle" dominant-baseline="central" fill="var(--text-normal)" font-family="'JetBrains Mono', monospace" font-size="22" font-weight="700">${displayText}</text>
        <text x="${CENTER}" y="${CENTER + 12}" text-anchor="middle" dominant-baseline="central" fill="var(--text-muted)" font-size="9" font-weight="500">${subText}</text>
      `}
      <text x="${CENTER}" y="${CENTER + 30}" text-anchor="middle" dominant-baseline="central" fill="${isToday ? 'var(--color-red)' : 'var(--text-muted)'}" font-size="7" font-weight="600" letter-spacing="0.5">${isToday ? 'HAPPY BIRTHDAY' : 'DAYS LEFT'}</text>
    </svg>
  `;
}
```

- [ ] **Step 2: Verify build**

Run: `cd F:/code/obsidian-birthday-plugin && npm run build`
Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add src/components/GaugeSpeedometer.ts
git commit -m "feat: add GaugeSpeedometer component with 270° arc"
```

---

### Task 7: Create CardPoker component

**Files:**
- Create: `src/components/CardPoker.ts`

- [ ] **Step 1: Create the CardPoker component**

Create `src/components/CardPoker.ts`:

```typescript
import { setIcon, Notice } from 'obsidian';
import type { App } from 'obsidian';
import type { BirthdayEntry } from '../types';
import { getDaysUntilNextBirthday, formatBirthdayDate, getAge } from '../utils';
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
      new BirthdayEditModal(app, (updated) => {
        const idx = birthdays.findIndex((b) => b.id === updated.id);
        if (idx !== -1) {
          birthdays[idx] = updated;
          onUpdate([...birthdays]);
        }
      }, entry).open();
    });

    const pinBtn = actionRow.createEl('button', {
      cls: `birthday-action-btn pin ${entry.pinned ? 'is-pinned' : ''}`,
    });
    setIcon(pinBtn, entry.pinned ? 'pin' : 'pin-off');
    pinBtn.append(entry.pinned ? ' 取消置顶' : ' 置顶');
    pinBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      entry.pinned = entry.pinned ? undefined : true;
      onUpdate([...birthdays]);
    });

    const delBtn = actionRow.createEl('button', { cls: 'birthday-action-btn delete' });
    setIcon(delBtn, 'trash-2');
    delBtn.append(' 删除');
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const filtered = birthdays.filter((b) => b.id !== entry.id);
      onUpdate(filtered);
      new Notice(`已删除 ${entry.name} 的生日记录`);
    });
  }
}
```

- [ ] **Step 2: Verify build**

Run: `cd F:/code/obsidian-birthday-plugin && npm run build`
Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add src/components/CardPoker.ts
git commit -m "feat: add CardPoker component with speedometer and suit decorations"
```

---

### Task 8: Create DatePicker component (Gregorian mode)

**Files:**
- Create: `src/components/DatePicker.ts`

- [ ] **Step 1: Create the DatePicker with Gregorian calendar grid**

Create `src/components/DatePicker.ts`:

```typescript
import { setIcon } from 'obsidian';
import { toLunar, toGregorian } from 'lunar';
import type { BirthdayEntry } from '../types';
import {
  getDaysInMonth,
  getWeekdayName,
  getLunarMonthName,
  getLunarDayName,
  WEEKDAY_NAMES,
  LUNAR_MONTH_NAMES,
  LUNAR_DAY_NAMES,
} from '../utils';

export interface DatePickerResult {
  month: number;
  day: number;
  calendarType: BirthdayEntry['calendarType'];
}

type CalendarMode = 'gregorian' | 'lunar';

interface DatePickerOptions {
  container: HTMLElement;
  initialMonth?: number;
  initialDay?: number;
  initialCalendarType?: BirthdayEntry['calendarType'];
  onChange: (result: DatePickerResult) => void;
}

/**
 * Full date picker component supporting Gregorian and Lunar modes.
 * Renders a calendar grid with mode toggle, month navigation, and info footer.
 */
export function renderDatePicker(opts: DatePickerOptions): void {
  const { container, onChange } = opts;

  let mode: CalendarMode = (opts.initialCalendarType === 'lunar' || opts.initialCalendarType === 'lunar-leap') ? 'lunar' : 'gregorian';
  let isLeapMonth = opts.initialCalendarType === 'lunar-leap';

  // Gregorian state
  const now = new Date();
  let gYear = now.getFullYear();
  let gMonth = opts.initialMonth || (now.getMonth() + 1);
  let gDay = opts.initialDay || now.getDate();

  // Lunar state
  let lunarMonth = opts.initialMonth || 5;
  let lunarDay = opts.initialDay || 1;

  // If initial is lunar, convert to gregorian for the gregorian view
  if (mode === 'lunar' || mode === 'gregorian') {
    if (opts.initialCalendarType === 'lunar' || opts.initialCalendarType === 'lunar-leap') {
      try {
        const result = toGregorian({ year: gYear, month: lunarMonth, day: lunarDay, isLeapMonth });
        gYear = result.date.getUTCFullYear();
        gMonth = result.date.getUTCMonth() + 1;
        gDay = result.date.getUTCDate();
      } catch (e) {
        // Fallback to current date
      }
    }
  }

  const picker = container.createDiv({ cls: 'birthday-datepicker' });

  function render(): void {
    picker.empty();

    // Header: mode toggle
    const header = picker.createDiv({ cls: 'dp-header' });
    header.createEl('span', { cls: 'dp-header-title', text: '选择生日日期' });

    const toggleGroup = header.createDiv({ cls: 'dp-calendar-toggle' });

    const gBtn = toggleGroup.createEl('button', {
      cls: `dp-toggle-btn${mode === 'gregorian' ? ' active' : ''}`,
      text: '公历',
    });
    gBtn.addEventListener('click', () => {
      if (mode !== 'gregorian') {
        // Convert lunar selection to gregorian
        if (lunarMonth && lunarDay) {
          try {
            const result = toGregorian({ year: gYear, month: lunarMonth, day: lunarDay, isLeapMonth });
            gYear = result.date.getUTCFullYear();
            gMonth = result.date.getUTCMonth() + 1;
            gDay = result.date.getUTCDate();
          } catch (e) { /* keep current */ }
        }
        mode = 'gregorian';
        isLeapMonth = false;
        render();
      }
    });

    const lBtn = toggleGroup.createEl('button', {
      cls: `dp-toggle-btn${mode === 'lunar' ? ' active' : ''}`,
      text: '农历',
    });
    lBtn.addEventListener('click', () => {
      if (mode !== 'lunar') {
        // Convert gregorian selection to lunar
        try {
          const result = toLunar({ year: gYear, month: gMonth, day: gDay });
          lunarMonth = result.lunar.month;
          lunarDay = result.lunar.day;
          isLeapMonth = result.lunar.isLeapMonth;
        } catch (e) { /* keep current */ }
        mode = 'lunar';
        render();
      }
    });

    // Leap month dropdown (only in lunar mode)
    if (mode === 'lunar') {
      const leapDropdown = toggleGroup.createEl('select', { cls: 'dp-leap-select' });
      leapDropdown.createEl('option', { value: 'normal', text: '正月' });
      // Check if current year has a leap month by trying each month
      // We'll populate this dynamically
      let hasLeap = false;
      for (let m = 1; m <= 12; m++) {
        try {
          const testDate = toGregorian({ year: gYear, month: m, day: 1, isLeapMonth: true });
          if (testDate) {
            hasLeap = true;
            // Find which month is the leap month
            const leapName = getLunarMonthName(m, true);
            const opt = leapDropdown.createEl('option', { value: `leap-${m}`, text: leapName });
            if (isLeapMonth && lunarMonth === m) opt.selected = true;
          }
        } catch (e) {
          // No leap month for this month, continue
        }
      }
      if (!hasLeap) {
        leapDropdown.style.display = 'none';
      }
      leapDropdown.addEventListener('change', () => {
        const val = leapDropdown.value;
        if (val === 'normal') {
          isLeapMonth = false;
        } else {
          const m = parseInt(val.replace('leap-', ''));
          lunarMonth = m;
          isLeapMonth = true;
        }
        render();
      });
    }

    // Navigation
    const nav = picker.createDiv({ cls: 'dp-nav' });

    const prevBtn = nav.createEl('button', { cls: 'dp-nav-btn' });
    setIcon(prevBtn, 'chevron-left');
    prevBtn.addEventListener('click', () => {
      if (mode === 'gregorian') {
        gMonth--;
        if (gMonth < 1) { gMonth = 12; gYear--; }
      } else {
        lunarMonth--;
        if (lunarMonth < 1) { lunarMonth = 12; }
        isLeapMonth = false;
      }
      render();
    });

    if (mode === 'gregorian') {
      nav.createEl('span', { cls: 'dp-nav-label', text: `${gYear}年 ${gMonth}月` });
    } else {
      nav.createEl('span', { cls: 'dp-nav-label', text: getLunarMonthName(lunarMonth, isLeapMonth) });
    }

    const nextBtn = nav.createEl('button', { cls: 'dp-nav-btn' });
    setIcon(nextBtn, 'chevron-right');
    nextBtn.addEventListener('click', () => {
      if (mode === 'gregorian') {
        gMonth++;
        if (gMonth > 12) { gMonth = 1; gYear++; }
      } else {
        lunarMonth++;
        if (lunarMonth > 12) { lunarMonth = 1; }
        isLeapMonth = false;
      }
      render();
    });

    // Quick input row
    const quickRow = picker.createDiv({ cls: 'dp-quick-row' });
    if (mode === 'gregorian') {
      const monthInput = quickRow.createEl('input', { cls: 'dp-quick-input', type: 'number', value: String(gMonth) });
      monthInput.setAttribute('min', '1');
      monthInput.setAttribute('max', '12');
      quickRow.createEl('span', { text: '月' });
      const dayInput = quickRow.createEl('input', { cls: 'dp-quick-input', type: 'number', value: String(gDay) });
      dayInput.setAttribute('min', '1');
      dayInput.setAttribute('max', '31');
      quickRow.createEl('span', { text: '日' });

      monthInput.addEventListener('change', () => {
        const v = parseInt(monthInput.value);
        if (v >= 1 && v <= 12) { gMonth = v; render(); }
      });
      dayInput.addEventListener('change', () => {
        const v = parseInt(dayInput.value);
        if (v >= 1 && v <= 31) { gDay = v; render(); }
      });
    }

    // Calendar grid
    if (mode === 'gregorian') {
      renderGregorianGrid(picker, gYear, gMonth, gDay, (newDay) => {
        gDay = newDay;
        emitChange();
        render();
      });
    } else {
      renderLunarGrid(picker, lunarMonth, lunarDay, isLeapMonth, gYear, (newDay) => {
        lunarDay = newDay;
        emitChange();
        render();
      });
    }

    // Footer: selection info + confirm
    renderFooter(picker);
  }

  function renderGregorianGrid(parent: HTMLElement, year: number, month: number, selectedDay: number, onSelect: (day: number) => void): void {
    // Weekday headers
    const weekdays = parent.createDiv({ cls: 'dp-weekdays' });
    for (const name of WEEKDAY_NAMES) {
      weekdays.createEl('div', { cls: 'dp-weekday', text: name });
    }

    const grid = parent.createDiv({ cls: 'dp-grid' });

    const firstDay = new Date(year, month - 1, 1).getDay();
    const daysInMonth = getDaysInMonth(year, month);
    const prevMonthDays = getDaysInMonth(year, month === 1 ? 12 : month - 1);

    const todayDate = new Date();
    const isCurrentMonth = todayDate.getFullYear() === year && todayDate.getMonth() + 1 === month;

    // Previous month padding
    for (let i = firstDay - 1; i >= 0; i--) {
      const dayNum = prevMonthDays - i;
      grid.createEl('button', { cls: 'dp-day other-month', text: String(dayNum) });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const classes = ['dp-day'];
      if (d === selectedDay) classes.push('selected');
      if (isCurrentMonth && d === todayDate.getDate()) classes.push('today');

      const btn = grid.createEl('button', { cls: classes.join(' '), text: String(d) });
      btn.addEventListener('click', () => onSelect(d));
    }

    // Next month padding
    const totalCells = firstDay + daysInMonth;
    const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let d = 1; d <= remaining; d++) {
      grid.createEl('button', { cls: 'dp-day other-month', text: String(d) });
    }
  }

  function renderLunarGrid(parent: HTMLElement, month: number, selectedDay: number, isLeap: boolean, year: number, onSelect: (day: number) => void): void {
    // Simplified weekday header for lunar
    const weekdays = parent.createDiv({ cls: 'dp-weekdays' });
    const shortNames = ['初', '一', '二', '三', '四', '五', '六'];
    for (const name of shortNames) {
      weekdays.createEl('div', { cls: 'dp-weekday', text: name });
    }

    const grid = parent.createDiv({ cls: 'dp-grid' });

    // Lunar months have at most 30 days
    for (let d = 1; d <= 30; d++) {
      const classes = ['dp-day'];
      if (d === selectedDay) classes.push('selected');

      // Check if this day exists in the lunar month by trying to convert
      let dayExists = true;
      try {
        toGregorian({ year, month, day: d, isLeapMonth: isLeap });
      } catch (e) {
        dayExists = false;
      }

      if (!dayExists) {
        classes.push('other-month');
      }

      const btn = grid.createEl('button', {
        cls: classes.join(' '),
        text: getLunarDayName(d),
      });

      if (dayExists) {
        btn.addEventListener('click', () => onSelect(d));
      }
    }
  }

  function renderFooter(parent: HTMLElement): void {
    const footer = parent.createDiv({ cls: 'dp-footer' });
    const info = footer.createDiv({ cls: 'dp-footer-info' });

    if (mode === 'gregorian') {
      info.createEl('span', { cls: 'dp-info-selected', text: `已选: ${gMonth}月${gDay}日` });
      // Show lunar equivalent
      try {
        const lunarResult = toLunar({ year: gYear, month: gMonth, day: gDay });
        const lunarStr = getLunarMonthName(lunarResult.lunar.month, lunarResult.lunar.isLeapMonth) + getLunarDayName(lunarResult.lunar.day);
        const weekday = getWeekdayName(new Date(gYear, gMonth - 1, gDay));
        info.createEl('span', { cls: 'dp-info-equiv', text: `= 农历 ${lunarStr}  ${weekday}` });
      } catch (e) { /* ignore */ }
    } else {
      const lunarStr = getLunarMonthName(lunarMonth, isLeapMonth) + getLunarDayName(lunarDay);
      info.createEl('span', { cls: 'dp-info-selected', text: `已选: 农历 ${lunarStr}` });
      // Show gregorian equivalent
      try {
        const gResult = toGregorian({ year: gYear, month: lunarMonth, day: lunarDay, isLeapMonth });
        const gDate = gResult.date;
        const gStr = `${gDate.getUTCMonth() + 1}月${gDate.getUTCDate()}日`;
        const weekday = getWeekdayName(gDate);
        info.createEl('span', { cls: 'dp-info-equiv', text: `= 公历 ${gStr}  ${weekday}` });
      } catch (e) { /* ignore */ }
    }

    // Today button
    const todayBtn = footer.createEl('button', { cls: 'dp-today-btn', text: '今天' });
    todayBtn.addEventListener('click', () => {
      const today = new Date();
      if (mode === 'gregorian') {
        gYear = today.getFullYear();
        gMonth = today.getMonth() + 1;
        gDay = today.getDate();
      } else {
        try {
          const result = toLunar({ year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() });
          lunarMonth = result.lunar.month;
          lunarDay = result.lunar.day;
          isLeapMonth = result.lunar.isLeapMonth;
          gYear = today.getFullYear();
        } catch (e) { /* ignore */ }
      }
      emitChange();
      render();
    });
  }

  function emitChange(): void {
    if (mode === 'gregorian') {
      onChange({ month: gMonth, day: gDay, calendarType: 'gregorian' });
    } else {
      onChange({
        month: lunarMonth,
        day: lunarDay,
        calendarType: isLeapMonth ? 'lunar-leap' : 'lunar',
      });
    }
  }

  // Initial render
  render();

  // Emit initial value
  emitChange();
}
```

- [ ] **Step 2: Verify build**

Run: `cd F:/code/obsidian-birthday-plugin && npm run build`
Expected: Build succeeds. The `toLunar` and `toGregorian` functions are imported from the `lunar` package.

- [ ] **Step 3: Commit**

```bash
git add src/components/DatePicker.ts
git commit -m "feat: add DatePicker component with Gregorian/Lunar modes and leap month"
```

---

### Task 9: Refactor BirthdayEditModal to use DatePicker

**Files:**
- Modify: `src/modal.ts`

- [ ] **Step 1: Replace the modal contents**

Replace the entire contents of `src/modal.ts` with:

```typescript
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

  private nameEl: HTMLInputElement;
  private birthYearEl: HTMLInputElement;
  private notesEl: HTMLTextAreaElement;
  private datePickerResult: DatePickerResult | null = null;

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

    // Validation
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

    const entry: BirthdayEntry = {
      id: this.entry?.id ?? generateId(),
      name,
      birthYear,
      month: this.datePickerResult.month,
      day: this.datePickerResult.day,
      calendarType: this.datePickerResult.calendarType,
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
```

- [ ] **Step 2: Verify build**

Run: `cd F:/code/obsidian-birthday-plugin && npm run build`
Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add src/modal.ts
git commit -m "refactor: replace manual date inputs with DatePicker component"
```

---

### Task 10: Refactor views.ts to use new components

**Files:**
- Modify: `src/views.ts`

- [ ] **Step 1: Replace views.ts with the new component-based version**

Replace the entire contents of `src/views.ts` with:

```typescript
import { ItemView, WorkspaceLeaf, Notice, setIcon } from 'obsidian';
import { VIEW_TYPE_BIRTHDAY } from './types';
import type { BirthdayEntry } from './types';
import type BirthdayPlugin from './main';
import { sortByUpcomingBirthday, getDaysUntilNextBirthday } from './utils';
import { renderStatsBar } from './components/StatsBar';
import { renderCardMinimal } from './components/CardMinimal';
import { renderCardPoker } from './components/CardPoker';
import { BirthdayEditModal } from './modal';

export class BirthdayDashboardView extends ItemView {
  private plugin: BirthdayPlugin;
  private birthdays: BirthdayEntry[] = [];
  private isWriting = false;
  private viewMode: 'list' | 'card' = 'card';
  private expandedCardId: string | null = null;

  constructor(leaf: WorkspaceLeaf, plugin: BirthdayPlugin) {
    super(leaf);
    this.plugin = plugin;
    this.icon = 'cake';
    this.viewMode = plugin.settings.viewMode;
  }

  getViewType(): string {
    return VIEW_TYPE_BIRTHDAY;
  }

  getDisplayText(): string {
    return '生日倒计时';
  }

  getIcon(): string {
    return 'cake';
  }

  async onOpen(): Promise<void> {
    await this.refreshData();
    this.render();
  }

  async refreshData(): Promise<void> {
    this.birthdays = await this.plugin.readBirthdaysFromFile();
  }

  render(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass('birthday-dashboard-container');

    this.renderHeader(containerEl);

    const content = containerEl.createDiv({ cls: 'birthday-dashboard-content' });

    // Stats bar
    renderStatsBar(content, this.birthdays);

    if (this.viewMode === 'card') {
      this.renderCardView(content);
    } else {
      this.renderListView(content);
    }

    // Listen for card expand events
    content.addEventListener('birthday-card-expand', ((e: CustomEvent) => {
      const entryId = e.detail.entryId;
      this.expandedCardId = this.expandedCardId === entryId ? null : entryId;
      this.render();
    }) as EventListener);
  }

  private renderHeader(container: HTMLElement): void {
    const header = container.createDiv({ cls: 'birthday-dashboard-header' });
    const titleRow = header.createDiv({ cls: 'birthday-dashboard-title-row' });
    const titleEl = titleRow.createEl('h2');
    const iconSpan = titleEl.createEl('span', { cls: 'birthday-title-icon' });
    setIcon(iconSpan, 'cake');
    titleEl.append(' 生日倒计时');

    const actionsGroup = titleRow.createDiv({ cls: 'birthday-header-actions' });

    // View mode toggle
    const toggleGroup = actionsGroup.createDiv({ cls: 'birthday-view-toggle' });

    const listBtn = toggleGroup.createEl('button', {
      cls: `birthday-toggle-btn ${this.viewMode === 'list' ? 'is-active' : ''}`,
      attr: { 'aria-label': '列表模式' },
    });
    setIcon(listBtn, 'list');
    listBtn.addEventListener('click', () => {
      if (this.viewMode !== 'list') {
        this.viewMode = 'list';
        this.plugin.settings.viewMode = 'list';
        this.plugin.saveSettings();
        this.render();
      }
    });

    const cardBtn = toggleGroup.createEl('button', {
      cls: `birthday-toggle-btn ${this.viewMode === 'card' ? 'is-active' : ''}`,
      attr: { 'aria-label': '卡片模式' },
    });
    setIcon(cardBtn, 'layout-grid');
    cardBtn.addEventListener('click', () => {
      if (this.viewMode !== 'card') {
        this.viewMode = 'card';
        this.plugin.settings.viewMode = 'card';
        this.plugin.saveSettings();
        this.render();
      }
    });

    // Add button
    const addBtn = actionsGroup.createEl('button', { cls: 'birthday-add-btn' });
    setIcon(addBtn, 'plus');
    addBtn.append(' 添加');
    addBtn.addEventListener('click', () => {
      new BirthdayEditModal(this.app, (entry) => {
        this.birthdays.push(entry);
        this.writeAndRefresh();
      }).open();
    });
  }

  private renderCardView(container: HTMLElement): void {
    if (this.birthdays.length === 0) {
      const empty = container.createDiv({ cls: 'birthday-empty-state' });
      empty.createEl('p', { text: '还没有添加生日记录' });
      empty.createEl('p', { text: '点击上方按钮添加好友的生日吧' });
      return;
    }

    const sorted = sortByUpcomingBirthday(this.birthdays);
    const cardStyle = this.plugin.settings.cardStyle;

    // Separate today vs upcoming
    const todayEntries: BirthdayEntry[] = [];
    const upcomingEntries: BirthdayEntry[] = [];

    for (const entry of sorted) {
      const days = getDaysUntilNextBirthday(entry);
      if (days === 0) {
        todayEntries.push(entry);
      } else {
        upcomingEntries.push(entry);
      }
    }

    const renderCard = cardStyle === 'poker' ? renderCardPoker : renderCardMinimal;
    const onUpdate = (updated: BirthdayEntry[]) => {
      this.birthdays = updated;
      this.writeAndRefresh();
    };

    // Today section
    if (todayEntries.length > 0) {
      const section = container.createDiv({ cls: 'birthday-section' });
      const title = section.createDiv({ cls: 'birthday-section-title today' });
      const dot = title.createEl('span', { cls: 'birthday-today-dot' });
      title.append(' 今天生日');

      const grid = section.createDiv({ cls: 'birthday-cards-grid' });
      for (let i = 0; i < todayEntries.length; i++) {
        renderCard({
          app: this.app,
          container: grid,
          entry: todayEntries[i],
          index: i,
          expandedCardId: this.expandedCardId,
          onUpdate,
          birthdays: this.birthdays,
        });
      }
    }

    // Upcoming section
    if (upcomingEntries.length > 0) {
      const section = container.createDiv({ cls: 'birthday-section' });
      section.createEl('div', {
        text: todayEntries.length > 0 ? '即将到来' : '所有生日',
        cls: 'birthday-section-title',
      });

      const grid = section.createDiv({ cls: 'birthday-cards-grid' });
      for (let i = 0; i < upcomingEntries.length; i++) {
        renderCard({
          app: this.app,
          container: grid,
          entry: upcomingEntries[i],
          index: todayEntries.length + i,
          expandedCardId: this.expandedCardId,
          onUpdate,
          birthdays: this.birthdays,
        });
      }
    }
  }

  private renderListView(container: HTMLElement): void {
    if (this.birthdays.length === 0) {
      const empty = container.createDiv({ cls: 'birthday-empty-state' });
      empty.createEl('p', { text: '还没有添加生日记录' });
      empty.createEl('p', { text: '点击上方按钮添加好友的生日吧' });
      return;
    }

    const sorted = sortByUpcomingBirthday(this.birthdays);

    const todayEntries: BirthdayEntry[] = [];
    const upcomingEntries: BirthdayEntry[] = [];

    for (const entry of sorted) {
      const days = getDaysUntilNextBirthday(entry);
      if (days === 0) {
        todayEntries.push(entry);
      } else {
        upcomingEntries.push(entry);
      }
    }

    if (todayEntries.length > 0) {
      const section = container.createDiv({ cls: 'birthday-section' });
      const title = section.createEl('h3', { cls: 'birthday-section-title today' });
      const dot = title.createEl('span', { cls: 'birthday-today-dot' });
      title.append(' 今天生日');

      for (const entry of todayEntries) {
        this.renderListEntry(section, entry, true);
      }
    }

    if (upcomingEntries.length > 0) {
      const section = container.createDiv({ cls: 'birthday-section' });
      section.createEl('h3', {
        text: todayEntries.length > 0 ? '即将到来' : '所有生日',
        cls: 'birthday-section-title',
      });

      for (const entry of upcomingEntries) {
        this.renderListEntry(section, entry, false);
      }
    }
  }

  private renderListEntry(container: HTMLElement, entry: BirthdayEntry, isToday: boolean): void {
    const days = getDaysUntilNextBirthday(entry);
    const { formatBirthdayDate, getAge, getCountdownLabel } = require('./utils');
    const age = getAge(entry);
    const dateStr = formatBirthdayDate(entry);
    const ageDisplay = age !== null ? ` · ${age}岁` : '';

    const card = container.createDiv({ cls: 'birthday-entry-card' });
    if (isToday) card.addClass('birthday-today');

    const topRow = card.createDiv({ cls: 'birthday-entry-top' });
    const nameEl = topRow.createEl('span', { text: entry.name, cls: 'birthday-entry-name' });

    const rightGroup = topRow.createDiv({ cls: 'birthday-entry-right' });

    if (days !== null) {
      rightGroup.createEl('span', {
        text: getCountdownLabel(days),
        cls: `birthday-entry-days ${isToday ? 'days-today' : ''}`,
      });
    } else {
      rightGroup.createEl('span', { text: '日期无效', cls: 'birthday-entry-days error' });
    }

    const actions = rightGroup.createDiv({ cls: 'birthday-card-actions' });

    const editBtn = actions.createEl('button', { cls: 'birthday-action-btn edit' });
    setIcon(editBtn, 'pencil');
    editBtn.setAttribute('aria-label', '编辑');
    editBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      new BirthdayEditModal(this.app, (updated) => {
        const idx = this.birthdays.findIndex((b) => b.id === updated.id);
        if (idx !== -1) {
          this.birthdays[idx] = updated;
          this.writeAndRefresh();
        }
      }, entry).open();
    });

    const delBtn = actions.createEl('button', { cls: 'birthday-action-btn delete' });
    setIcon(delBtn, 'trash-2');
    delBtn.setAttribute('aria-label', '删除');
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.birthdays = this.birthdays.filter((b) => b.id !== entry.id);
      this.writeAndRefresh();
      new Notice(`已删除 ${entry.name} 的生日记录`);
    });

    const pinBtn = actions.createEl('button', {
      cls: `birthday-action-btn pin ${entry.pinned ? 'is-pinned' : ''}`,
    });
    setIcon(pinBtn, entry.pinned ? 'pin' : 'pin-off');
    pinBtn.setAttribute('aria-label', entry.pinned ? '取消置顶' : '置顶');
    pinBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      entry.pinned = entry.pinned ? undefined : true;
      this.writeAndRefresh();
    });

    const bottomRow = card.createDiv({ cls: 'birthday-entry-bottom' });
    bottomRow.createEl('span', { text: `${dateStr}${ageDisplay}`, cls: 'birthday-entry-date' });

    if (entry.notes) {
      card.createEl('div', { text: entry.notes, cls: 'birthday-entry-notes' });
    }
  }

  private async writeAndRefresh(): Promise<void> {
    this.isWriting = true;
    await this.plugin.writeBirthdaysToFile(this.birthdays);
    this.isWriting = false;
    this.render();
  }

  async onFileChanged(): Promise<void> {
    if (this.isWriting) return;
    await this.refreshData();
    this.render();
  }
}
```

- [ ] **Step 2: Fix the `require` in renderListEntry — use proper static imports**

The `renderListEntry` method uses `require('./utils')` which is wrong. Fix by adding the imports at the top of the file. The correct imports already exist — `getDaysUntilNextBirthday` is imported. Add the missing ones:

At line 7 of the file, change:
```typescript
import { sortByUpcomingBirthday, getDaysUntilNextBirthday } from './utils';
```
to:
```typescript
import { sortByUpcomingBirthday, getDaysUntilNextBirthday, formatBirthdayDate, getAge, getCountdownLabel } from './utils';
```

Then in `renderListEntry`, remove the `require` line and use the imported functions directly.

- [ ] **Step 3: Verify build**

Run: `cd F:/code/obsidian-birthday-plugin && npm run build`
Expected: Build succeeds.

- [ ] **Step 4: Commit**

```bash
git add src/views.ts
git commit -m "refactor: use new card components and StatsBar in views.ts"
```

---

### Task 11: Extend settings.ts with card style option

**Files:**
- Modify: `src/settings.ts`

- [ ] **Step 1: Add card style dropdown to settings**

Replace the contents of `src/settings.ts` with:

```typescript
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
```

- [ ] **Step 2: Verify build**

Run: `cd F:/code/obsidian-birthday-plugin && npm run build`
Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add src/settings.ts
git commit -m "feat: add card style dropdown to settings panel"
```

---

### Task 12: Update main.ts refresh interval

**Files:**
- Modify: `src/main.ts`

- [ ] **Step 1: Change the refresh interval from hourly to every minute**

In `src/main.ts`, find line 166:
```typescript
        window.setInterval(() => {
          this.refreshView();
        }, 60 * 60 * 1000)
```

Replace with:
```typescript
        window.setInterval(() => {
          this.refreshView();
        }, 60 * 1000)
```

- [ ] **Step 2: Verify build**

Run: `cd F:/code/obsidian-birthday-plugin && npm run build`
Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add src/main.ts
git commit -m "fix: change view refresh interval from hourly to every minute"
```

---

### Task 13: Rewrite styles.css

**Files:**
- Modify: `styles.css`

- [ ] **Step 1: Replace styles.css with new component styles**

Replace the entire contents of `styles.css` with the following. This is the largest single file change — it covers all new components plus kept list-view styles:

```css
/* ============================================= */
/*  Dashboard Container                          */
/* ============================================= */
.birthday-dashboard-container {
  padding: 16px 24px;
  height: 100%;
  overflow-y: auto;
  max-width: 900px;
  margin: 0 auto;
}

/* ============================================= */
/*  Header                                       */
/* ============================================= */
.birthday-dashboard-header {
  margin-bottom: 16px;
}

.birthday-dashboard-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--background-modifier-border);
}

.birthday-dashboard-title-row h2 {
  margin: 0;
  font-size: 1.3em;
  display: flex;
  align-items: center;
  gap: 8px;
}

.birthday-title-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  color: var(--text-muted);
}

.birthday-title-icon svg {
  width: 22px;
  height: 22px;
}

.birthday-header-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

/* View mode toggle */
.birthday-view-toggle {
  display: flex;
  gap: 2px;
  background: var(--background-modifier-border);
  border-radius: 6px;
  padding: 2px;
}

.birthday-toggle-btn {
  background: transparent;
  border: none;
  padding: 4px 8px;
  cursor: pointer;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  transition: background 0.15s ease, color 0.15s ease;
}

.birthday-toggle-btn:hover { color: var(--text-normal); }

.birthday-toggle-btn.is-active {
  background: var(--background-primary);
  color: var(--interactive-accent);
}

.birthday-toggle-btn svg {
  width: 16px;
  height: 16px;
}

/* Add button */
.birthday-add-btn {
  padding: 6px 14px;
  background: var(--interactive-accent);
  color: var(--text-on-accent);
  border: none;
  border-radius: 8px;
  font-size: 0.9em;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: opacity 0.15s ease;
}

.birthday-add-btn:hover { opacity: 0.9; }

.birthday-add-btn svg {
  width: 16px;
  height: 16px;
}

/* ============================================= */
/*  Stats Bar                                    */
/* ============================================= */
.birthday-stats-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.birthday-stats-chip {
  background: var(--background-primary-alt);
  border: 1px solid var(--background-modifier-border);
  border-radius: 10px;
  padding: 8px 16px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.birthday-stats-num {
  font-family: 'JetBrains Mono', monospace;
  font-weight: 700;
  font-size: 18px;
  color: var(--interactive-accent);
  line-height: 1;
}

.birthday-stats-today { color: var(--color-red); }
.birthday-stats-soon { color: var(--color-orange); }

.birthday-stats-label {
  color: var(--text-muted);
  font-size: 12px;
}

.birthday-stats-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-red);
  animation: birthday-pulse 2s ease-in-out infinite;
}

@keyframes birthday-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

/* ============================================= */
/*  Section Titles                               */
/* ============================================= */
.birthday-section {
  margin-bottom: 20px;
}

.birthday-section-title {
  font-size: 0.85em;
  margin: 0 0 12px 0;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
}

.birthday-section-title.today {
  color: var(--color-red);
}

.birthday-today-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-red);
  flex-shrink: 0;
  animation: birthday-pulse 2s ease-in-out infinite;
}

/* ============================================= */
/*  Cards Grid                                   */
/* ============================================= */
.birthday-cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 14px;
}

/* ============================================= */
/*  Card Minimal                                 */
/* ============================================= */
.birthday-card-minimal {
  width: 100%;
  height: 164px;
  background: var(--background-primary-alt);
  border: 1px solid var(--background-modifier-border);
  border-radius: 14px;
  position: relative;
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.birthday-card-minimal:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 24px rgba(0,0,0,0.15);
  border-color: var(--interactive-accent);
}

.birthday-card-minimal.is-today {
  border-color: var(--color-red);
  border-width: 1.5px;
  background: color-mix(in srgb, var(--color-red) 6%, var(--background-primary-alt));
}

.birthday-card-minimal.is-today:hover {
  box-shadow: 0 8px 24px rgba(255, 68, 102, 0.15);
}

.birthday-card-min-top {
  padding: 14px 18px 0 18px;
}

.birthday-card-min-name-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.birthday-card-pin {
  display: inline-flex;
  color: var(--color-orange);
}

.birthday-card-pin svg {
  width: 14px;
  height: 14px;
}

.birthday-card-min-name {
  font-size: 17px;
  font-weight: 600;
  color: var(--text-normal);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.birthday-card-min-date {
  font-size: 11px;
  color: var(--text-muted);
  margin-top: 2px;
}

.birthday-card-min-middle {
  padding: 8px 18px 0 18px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.birthday-card-min-bottom {
  padding: 0 18px 12px 18px;
}

/* Progress bar */
.birthday-progress-bar {
  height: 4px;
  background: var(--background-modifier-border);
  border-radius: 2px;
  overflow: hidden;
}

.birthday-progress-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.3s ease;
}

.birthday-progress-fill.soon {
  background: linear-gradient(90deg, var(--color-red), var(--color-orange));
}

.birthday-progress-fill.normal {
  background: linear-gradient(90deg, var(--interactive-accent), #9988ff);
}

.birthday-progress-fill.far {
  background: linear-gradient(90deg, var(--text-muted), var(--background-modifier-border));
}

/* Calendar type tag */
.birthday-card-tag {
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 8px;
  font-weight: 500;
  display: inline-block;
}

.birthday-card-tag.solar {
  background: color-mix(in srgb, var(--interactive-accent) 15%, transparent);
  color: var(--interactive-accent);
}

.birthday-card-tag.lunar {
  background: color-mix(in srgb, var(--color-orange) 15%, transparent);
  color: var(--color-orange);
}

/* ============================================= */
/*  Odometer Gauge                               */
/* ============================================= */
.birthday-odo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.birthday-odo-digits {
  display: flex;
  gap: 3px;
}

.birthday-odo-digit {
  width: 32px;
  height: 42px;
  background: var(--background-modifier-border);
  border: 1px solid var(--background-modifier-border);
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'JetBrains Mono', monospace;
  font-size: 22px;
  font-weight: 700;
  color: var(--text-normal);
  position: relative;
  overflow: hidden;
}

.birthday-odo-digit::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  height: 1px;
  background: rgba(128, 128, 128, 0.1);
}

.birthday-odo-digit.birthday-odo-today {
  color: var(--color-red);
  background: color-mix(in srgb, var(--color-red) 10%, var(--background-modifier-border));
  border-color: color-mix(in srgb, var(--color-red) 30%, var(--background-modifier-border));
  box-shadow: 0 0 10px color-mix(in srgb, var(--color-red) 20%, transparent);
}

.birthday-odo-label {
  font-size: 11px;
  color: var(--text-muted);
  font-weight: 500;
  letter-spacing: 1px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.birthday-odo-label svg {
  width: 12px;
  height: 12px;
}

.birthday-odo-label-today {
  color: var(--color-red);
  font-weight: 600;
}

/* ============================================= */
/*  Card Poker                                   */
/* ============================================= */
.birthday-card-poker {
  width: 100%;
  height: 164px;
  background: linear-gradient(145deg, var(--background-primary-alt), var(--background-secondary));
  border: 1.5px solid var(--background-modifier-border);
  border-radius: 14px;
  position: relative;
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.birthday-card-poker:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 24px rgba(0,0,0,0.2);
  border-color: var(--interactive-accent);
}

.birthday-card-poker.is-today {
  border-color: var(--color-red);
  background: linear-gradient(145deg, color-mix(in srgb, var(--color-red) 12%, var(--background-primary-alt)), var(--background-secondary));
}

.birthday-card-poker.is-today:hover {
  box-shadow: 0 8px 24px rgba(255, 68, 102, 0.15);
}

.birthday-card-corner {
  position: absolute;
  font-size: 10px;
  color: var(--text-muted);
  opacity: 0.3;
  font-weight: 600;
  pointer-events: none;
}

.birthday-card-corner.top-left { top: 6px; left: 10px; }
.birthday-card-corner.bottom-right { bottom: 6px; right: 10px; transform: rotate(180deg); }

.birthday-card-poker-inner {
  display: flex;
  height: 100%;
  padding: 16px;
  gap: 12px;
  align-items: center;
}

.birthday-card-poker-gauge {
  flex-shrink: 0;
  width: 100px;
  height: 100px;
}

.birthday-card-poker-gauge svg {
  display: block;
}

.birthday-card-poker-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
}

.birthday-card-poker-name-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.birthday-card-poker-name {
  font-size: 17px;
  font-weight: 600;
  color: var(--text-normal);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.birthday-card-poker-date {
  font-size: 12px;
  color: var(--text-muted);
}

.birthday-card-poker-age {
  font-size: 12px;
  color: var(--interactive-accent);
  font-weight: 500;
}

.birthday-card-poker-notes {
  font-size: 11px;
  color: var(--text-faint);
  font-style: italic;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ============================================= */
/*  Gauge Speedometer                            */
/* ============================================= */
.birthday-gauge {
  color: var(--text-normal);
}

.birthday-gauge svg {
  display: block;
}

/* ============================================= */
/*  Card Shared (details, actions)               */
/* ============================================= */
.birthday-card-details {
  padding: 0 16px 14px 16px;
  border-top: 1px solid var(--background-modifier-border);
  animation: birthday-slide-down 0.2s ease;
}

@keyframes birthday-slide-down {
  from { opacity: 0; max-height: 0; }
  to { opacity: 1; max-height: 200px; }
}

.birthday-card-notes {
  font-size: 0.85em;
  color: var(--text-muted);
  padding: 10px 0 8px 0;
  font-style: italic;
}

.birthday-card-action-row {
  display: flex;
  gap: 6px;
  padding-top: 6px;
}

.birthday-action-btn {
  background: transparent;
  border: none;
  padding: 4px;
  cursor: pointer;
  border-radius: 4px;
  opacity: 0.4;
  transition: opacity 0.15s ease, background 0.15s ease;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
}

.birthday-action-btn svg {
  width: 16px;
  height: 16px;
}

.birthday-action-btn:hover {
  opacity: 1;
  background: var(--background-modifier-hover);
  color: var(--text-normal);
}

.birthday-action-btn.delete:hover {
  color: var(--color-red);
  background: color-mix(in srgb, var(--color-red) 10%, transparent);
}

.birthday-card-action-row .birthday-action-btn {
  opacity: 1;
  padding: 4px 10px;
  font-size: 0.85em;
  gap: 4px;
  border-radius: 6px;
  background: var(--background-modifier-hover);
}

.birthday-card-action-row .birthday-action-btn:hover {
  background: var(--background-modifier-border);
}

.birthday-card-action-row .birthday-action-btn.delete:hover {
  color: var(--color-red);
  background: color-mix(in srgb, var(--color-red) 10%, transparent);
}

.birthday-card-action-row .birthday-action-btn.pin.is-pinned {
  color: var(--interactive-accent);
}

.birthday-action-btn.pin.is-pinned {
  opacity: 1;
  color: var(--interactive-accent);
}

.birthday-action-btn.pin.is-pinned:hover {
  background: color-mix(in srgb, var(--interactive-accent) 15%, transparent);
}

/* ============================================= */
/*  Date Picker                                  */
/* ============================================= */
.birthday-datepicker {
  border: 1px solid var(--background-modifier-border);
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 12px;
}

.dp-header {
  padding: 12px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--background-modifier-border);
}

.dp-header-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-normal);
}

.dp-calendar-toggle {
  display: flex;
  gap: 2px;
  background: var(--background-modifier-border);
  border-radius: 6px;
  padding: 2px;
}

.dp-toggle-btn {
  padding: 3px 10px;
  font-size: 12px;
  border: none;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.15s;
}

.dp-toggle-btn.active {
  background: var(--interactive-accent);
  color: var(--text-on-accent);
}

.dp-leap-select {
  padding: 3px 6px;
  font-size: 11px;
  border: 1px solid var(--background-modifier-border);
  border-radius: 4px;
  background: var(--background-primary);
  color: var(--text-normal);
  cursor: pointer;
}

.dp-nav {
  padding: 8px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.dp-nav-btn {
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  transition: background 0.15s;
}

.dp-nav-btn:hover {
  background: var(--background-modifier-hover);
  color: var(--text-normal);
}

.dp-nav-btn svg {
  width: 16px;
  height: 16px;
}

.dp-nav-label {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-normal);
}

.dp-quick-row {
  padding: 0 16px 8px 16px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-muted);
}

.dp-quick-input {
  width: 48px;
  padding: 3px 6px;
  font-size: 12px;
  text-align: center;
  border: 1px solid var(--background-modifier-border);
  border-radius: 4px;
  background: var(--background-primary);
  color: var(--text-normal);
  font-family: 'JetBrains Mono', monospace;
}

.dp-quick-input:focus {
  border-color: var(--interactive-accent);
  outline: none;
}

.dp-weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  padding: 0 12px;
  margin-bottom: 2px;
}

.dp-weekday {
  text-align: center;
  font-size: 11px;
  color: var(--text-muted);
  font-weight: 500;
  padding: 4px 0;
}

.dp-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  padding: 0 10px 10px 10px;
  gap: 2px;
}

.dp-day {
  text-align: center;
  padding: 6px 0;
  font-size: 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s;
  color: var(--text-normal);
  border: none;
  background: none;
}

.dp-day:hover {
  background: var(--background-modifier-hover);
}

.dp-day.today {
  color: var(--interactive-accent);
  font-weight: 700;
  box-shadow: inset 0 0 0 1px var(--interactive-accent);
}

.dp-day.selected {
  background: var(--interactive-accent);
  color: var(--text-on-accent);
  font-weight: 600;
}

.dp-day.other-month {
  color: var(--text-faint);
  opacity: 0.4;
  cursor: default;
}

.dp-footer {
  padding: 10px 16px;
  border-top: 1px solid var(--background-modifier-border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.dp-footer-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.dp-info-selected {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-normal);
}

.dp-info-equiv {
  font-size: 11px;
  color: var(--text-muted);
}

.dp-today-btn {
  padding: 4px 12px;
  font-size: 12px;
  border: 1px solid var(--background-modifier-border);
  border-radius: 6px;
  background: var(--background-primary);
  color: var(--text-muted);
  cursor: pointer;
  transition: all 0.15s;
}

.dp-today-btn:hover {
  border-color: var(--interactive-accent);
  color: var(--interactive-accent);
}

/* ============================================= */
/*  List View (kept from original)               */
/* ============================================= */
.birthday-entry-card {
  background: var(--background-primary-alt);
  border-radius: 8px;
  padding: 12px 16px;
  margin-bottom: 8px;
  border: 1px solid var(--background-modifier-border);
  transition: background 0.2s ease;
}

.birthday-entry-card:hover {
  background: var(--background-modifier-hover);
}

.birthday-entry-card.birthday-today {
  background: color-mix(in srgb, var(--color-red) 6%, transparent);
  border-color: var(--color-red);
  border-width: 1.5px;
}

.birthday-entry-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.birthday-entry-name {
  font-size: 1.05em;
  font-weight: 600;
  color: var(--text-normal);
}

.birthday-entry-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.birthday-entry-days {
  font-size: 0.85em;
  font-weight: 500;
  color: var(--text-accent);
  white-space: nowrap;
}

.birthday-entry-days.days-today {
  color: var(--color-red);
  font-weight: bold;
  font-size: 0.9em;
}

.birthday-entry-days.error {
  color: var(--text-muted);
}

.birthday-card-actions {
  display: flex;
  gap: 2px;
}

.birthday-entry-bottom {
  display: flex;
  align-items: center;
  gap: 4px;
}

.birthday-entry-date {
  font-size: 0.8em;
  color: var(--text-muted);
}

.birthday-entry-notes {
  font-size: 0.75em;
  color: var(--text-faint);
  margin-top: 4px;
  font-style: italic;
}

/* ============================================= */
/*  Empty State                                  */
/* ============================================= */
.birthday-empty-state {
  text-align: center;
  padding: 48px 16px;
  color: var(--text-muted);
}

.birthday-empty-state p {
  margin: 8px 0;
}

/* ============================================= */
/*  Settings                                     */
/* ============================================= */
.birthday-settings-hint {
  color: var(--text-muted);
  font-size: 0.85em;
  margin-top: 16px;
}

/* ============================================= */
/*  Modal                                        */
/* ============================================= */
.birthday-modal-form {
  padding: 8px 0;
}

.birthday-modal-datepicker {
  margin-bottom: 8px;
}

.birthday-modal-buttons {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--background-modifier-border);
}
```

- [ ] **Step 2: Verify build**

Run: `cd F:/code/obsidian-birthday-plugin && npm run build`
Expected: Build succeeds.

- [ ] **Step 3: Commit**

```bash
git add styles.css
git commit -m "feat: rewrite styles for new card components, date picker, and stats bar"
```

---

### Task 14: Fix main.ts `parseBirthdayTable` to handle `lunar-leap`

**Files:**
- Modify: `src/main.ts`

- [ ] **Step 1: Update the table parser to recognize `闰农历`**

In `src/main.ts`, find the line in `parseBirthdayTable` (around line 77):
```typescript
      const calendarType: 'gregorian' | 'lunar' = calendarTypeStr.includes('农历') ? 'lunar' : 'gregorian';
```

Replace with:
```typescript
      let calendarType: 'gregorian' | 'lunar' | 'lunar-leap' = 'gregorian';
      if (calendarTypeStr.includes('闰')) {
        calendarType = 'lunar-leap';
      } else if (calendarTypeStr.includes('农历')) {
        calendarType = 'lunar';
      }
```

- [ ] **Step 2: Update `generateBirthdayTable` to handle `lunar-leap`**

In `src/main.ts`, find the line in `generateBirthdayTable` (around line 107):
```typescript
    const typeLabel = entry.calendarType === 'lunar' ? '农历' : '公历';
```

Replace with:
```typescript
    let typeLabel: string;
    if (entry.calendarType === 'lunar-leap') typeLabel = '闰农历';
    else if (entry.calendarType === 'lunar') typeLabel = '农历';
    else typeLabel = '公历';
```

- [ ] **Step 3: Verify build**

Run: `cd F:/code/obsidian-birthday-plugin && npm run build`
Expected: Build succeeds.

- [ ] **Step 4: Commit**

```bash
git add src/main.ts
git commit -m "feat: support lunar-leap in markdown table parser and serializer"
```

---

### Task 15: Final build and integration test

**Files:**
- None (verification only)

- [ ] **Step 1: Clean build**

Run: `cd F:/code/obsidian-birthday-plugin && rm -f main.js && npm run build`
Expected: Build succeeds, `main.js` is generated.

- [ ] **Step 2: Verify no TypeScript errors**

Run: `cd F:/code/obsidian-birthday-plugin && npx tsc --noEmit`
Expected: No errors (warnings about unused variables are OK).

- [ ] **Step 3: Manual test checklist**

Copy `main.js` and `styles.css` to an Obsidian vault's `.obsidian/plugins/obsidian-birthday-plugin/` folder and verify:
1. Panel opens with stats bar showing correct counts
2. Minimal card style shows odometer digits + progress bar
3. Poker card style (change in settings) shows speedometer + suit corners
4. "Today" birthdays show red styling in both card styles
5. Click card to expand → shows edit/pin/delete buttons
6. Add birthday → DatePicker opens with Gregorian calendar grid
7. Toggle to Lunar mode → shows Chinese day names
8. Select a date → footer shows both Gregorian and Lunar equivalents
9. Confirm → birthday appears in the panel
10. Settings page shows card style dropdown

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "feat: complete birthday UI redesign — cards, gauges, date picker, stats"
```
