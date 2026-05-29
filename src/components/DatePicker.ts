import { setIcon } from 'obsidian';
import { toLunar, toGregorian } from 'lunar';
import type { BirthdayEntry } from '../types';
import {
  getDaysInMonth,
  getWeekdayName,
  getLunarMonthName,
  getLunarDayName,
  WEEKDAY_NAMES,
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
      let hasLeap = false;
      for (let m = 1; m <= 12; m++) {
        try {
          const testDate = toGregorian({ year: gYear, month: m, day: 1, isLeapMonth: true });
          if (testDate) {
            hasLeap = true;
            const leapName = getLunarMonthName(m, true);
            const opt = leapDropdown.createEl('option', { value: `leap-${m}`, text: leapName });
            if (isLeapMonth && lunarMonth === m) opt.selected = true;
          }
        } catch (e) {
          // No leap month for this month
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

    // Footer
    renderFooter(picker);
  }

  function renderGregorianGrid(parent: HTMLElement, year: number, month: number, selectedDay: number, onSelect: (day: number) => void): void {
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

    for (let i = firstDay - 1; i >= 0; i--) {
      grid.createEl('button', { cls: 'dp-day other-month', text: String(prevMonthDays - i) });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const classes = ['dp-day'];
      if (d === selectedDay) classes.push('selected');
      if (isCurrentMonth && d === todayDate.getDate()) classes.push('today');

      const btn = grid.createEl('button', { cls: classes.join(' '), text: String(d) });
      btn.addEventListener('click', () => onSelect(d));
    }

    const totalCells = firstDay + daysInMonth;
    const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let d = 1; d <= remaining; d++) {
      grid.createEl('button', { cls: 'dp-day other-month', text: String(d) });
    }
  }

  function renderLunarGrid(parent: HTMLElement, month: number, selectedDay: number, isLeap: boolean, year: number, onSelect: (day: number) => void): void {
    const weekdays = parent.createDiv({ cls: 'dp-weekdays' });
    const shortNames = ['初', '一', '二', '三', '四', '五', '六'];
    for (const name of shortNames) {
      weekdays.createEl('div', { cls: 'dp-weekday', text: name });
    }

    const grid = parent.createDiv({ cls: 'dp-grid' });

    for (let d = 1; d <= 30; d++) {
      const classes = ['dp-day'];
      if (d === selectedDay) classes.push('selected');

      let dayExists = true;
      try {
        toGregorian({ year, month, day: d, isLeapMonth: isLeap });
      } catch (e) {
        dayExists = false;
      }

      if (!dayExists) classes.push('other-month');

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
      try {
        const lunarResult = toLunar({ year: gYear, month: gMonth, day: gDay });
        const lunarStr = getLunarMonthName(lunarResult.lunar.month, lunarResult.lunar.isLeapMonth) + getLunarDayName(lunarResult.lunar.day);
        const weekday = getWeekdayName(new Date(gYear, gMonth - 1, gDay));
        info.createEl('span', { cls: 'dp-info-equiv', text: `= 农历 ${lunarStr}  ${weekday}` });
      } catch (e) { /* ignore */ }
    } else {
      const lunarStr = getLunarMonthName(lunarMonth, isLeapMonth) + getLunarDayName(lunarDay);
      info.createEl('span', { cls: 'dp-info-selected', text: `已选: 农历 ${lunarStr}` });
      try {
        const gResult = toGregorian({ year: gYear, month: lunarMonth, day: lunarDay, isLeapMonth });
        const gDate = gResult.date;
        const gStr = `${gDate.getUTCMonth() + 1}月${gDate.getUTCDate()}日`;
        const weekday = getWeekdayName(gDate);
        info.createEl('span', { cls: 'dp-info-equiv', text: `= 公历 ${gStr}  ${weekday}` });
      } catch (e) { /* ignore */ }
    }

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

  render();
  emitChange();
}
