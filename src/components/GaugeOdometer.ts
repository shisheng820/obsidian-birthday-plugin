import { setIcon } from 'obsidian';

/**
 * Renders a 3-digit odometer-style countdown display.
 * Used in the minimal card style.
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
