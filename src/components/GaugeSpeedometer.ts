/**
 * SVG constants for the 270° arc speedometer gauge.
 */
const SIZE = 100;
const CENTER = SIZE / 2;
const RADIUS = 38;
const STROKE = 5;

/**
 * Arc path for 270° speedometer (from bottom-left to bottom-right, sweeping clockwise).
 */
function arcPath(cx: number, cy: number, r: number): string {
  const startAngle = (135 * Math.PI) / 180;
  const endAngle = (405 * Math.PI) / 180;

  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(endAngle);
  const y2 = cy + r * Math.sin(endAngle);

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
 */
export function renderGaugeSpeedometer(container: HTMLElement, days: number | null): void {
  const wrapper = container.createDiv({ cls: 'birthday-gauge' });

  const totalLen = arcLength(RADIUS);
  const pathD = arcPath(CENTER, CENTER, RADIUS);

  let displayText: string;
  let subText: string;
  let fillRatio: number;

  if (days === null) {
    displayText = '?';
    subText = '无效';
    fillRatio = 0;
  } else if (days === 0) {
    displayText = '';
    subText = '';
    fillRatio = 1;
  } else {
    displayText = String(days);
    subText = '天';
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
      <path d="${pathD}" fill="none" stroke="var(--background-modifier-border)" stroke-width="${STROKE}" stroke-linecap="round"/>
      <path d="${pathD}" fill="none" stroke="${isToday ? 'var(--color-red)' : `url(#${gradientId})`}" stroke-width="${isToday ? 6 : STROKE}"
        stroke-linecap="round" stroke-dasharray="${totalLen.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"/>
      <circle cx="${CENTER}" cy="${CENTER}" r="${RADIUS - 7}" fill="none" stroke="var(--background-modifier-border)" stroke-width="0.5" stroke-dasharray="1.5 8" opacity="0.5"/>
      <circle cx="${CENTER}" cy="${CENTER - 5}" r="18" fill="var(--interactive-accent)" opacity="0.04"/>
      ${isToday ? `
        <text x="${CENTER}" y="${CENTER - 6}" text-anchor="middle" dominant-baseline="central" fill="var(--color-red)" font-size="16" font-weight="700">★</text>
        <text x="${CENTER}" y="${CENTER + 10}" text-anchor="middle" dominant-baseline="central" fill="var(--color-red)" font-size="9" font-weight="600">今天!</text>
      ` : `
        <text x="${CENTER}" y="${CENTER - 6}" text-anchor="middle" dominant-baseline="central" fill="var(--text-normal)" font-family="'JetBrains Mono', monospace" font-size="22" font-weight="700">${displayText}</text>
        <text x="${CENTER}" y="${CENTER + 12}" text-anchor="middle" dominant-baseline="central" fill="var(--text-muted)" font-size="9" font-weight="500">${subText}</text>
      `}
      <text x="${CENTER}" y="${CENTER + 30}" text-anchor="middle" dominant-baseline="central" fill="${isToday ? 'var(--color-red)' : 'var(--text-muted)'}" font-size="7" font-weight="600" letter-spacing="0.5">${isToday ? 'HAPPY BIRTHDAY' : 'DAYS LEFT'}</text>
    </svg>
  `;
}
