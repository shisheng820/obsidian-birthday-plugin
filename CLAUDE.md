# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Watch mode — rebuild main.js on every file change
npm run build        # Production build — single rebuild, no sourcemap
```

There are no tests or linter configured.

## Architecture

This is an **Obsidian plugin** (v2.3.3) that tracks friends' birthdays with a countdown dashboard. Supports Gregorian and Lunar (including leap month) calendars, notifications, grouping/filtering, calendar views, and zodiac/constellation indicators. Targets Obsidian v0.15.0+, ES2018. Builds to a single CommonJS bundle (`main.js`) via esbuild.

### Data flow

```
生日.md (Markdown table, 9 columns)  ←→  BirthdayPlugin  ←→  BirthdayDashboardView
   ↕                                           ↕                       ↕
用户手动编辑                            data.json               FilterBar
                                  (NotificationState)        MonthCalendar / YearHeatmap
```

- **Storage**: Birthday data in Markdown table (`## 生日记录` heading, 9 columns). Notification dedup state in Obsidian's `data.json`. Settings in `data.json`.
- **Reactivity**: Vault `modify` event triggers view refresh. 60-second interval refreshes countdowns and runs `checkAndNotify()`.
- **Backward compatibility**: Parser accepts old 8-column tables, missing columns default to empty.

### Source structure

| File | Role |
|---|---|
| `src/main.ts` | Plugin entry. Registers view, ribbon icon + badge, command, settings tab, file watcher. Contains `checkAndNotify()` (Notice + OS + advance reminders), `parseBirthdayTable` (9-column, data validation), `generateBirthdayTable`. |
| `src/types.ts` | `BirthdayEntry` (id, name, birthYear, month, day, calendarType, notes, createdAt, pinned, pinOrder, **group**), `BirthdayPluginSettings` (8 fields including notification, badge, celebration, groupOrder), `NotificationState`. |
| `src/views.ts` | `BirthdayDashboardView` — dashboard with 4 view modes (list/card/month/year), FilterBar integration, confetti trigger, error boundary wrapper, zodiac/constellation/milestone display. |
| `src/settings.ts` | Settings panel: file path, card style, OS notification toggle, advance reminder checkboxes (1/3/7 days), ribbon badge toggle, celebration effects toggle. |
| `src/modal.ts` | `BirthdayEditModal` — add/edit with group dropdown (auto-populated from data + custom input). |
| `src/utils.ts` | Pure functions: date math (`getDaysUntilNextBirthday`, `getAge`), lunar formatting, sorting, countdown labels, `getZodiac()`, `getConstellation()`, `isMilestoneAge()`, `validateEntry()`, `findDuplicateEntry()`. |

### Components (`src/components/`)

All components are standalone render functions (raw DOM, no framework).

| Component | Purpose |
|---|---|
| `FilterBar.ts` | **v2.2** — Search input, group dropdown, month quick-filters (本月/下月). Exports `FilterState`, `renderFilterBar()`. |
| `MonthCalendar.ts` | **v2.2** — 7×6 calendar grid with lunar→Gregorian mapping per displayed month. Navigation, birthday markers with 🌙 icon for lunar entries. |
| `YearHeatmap.ts` | **v2.2** — 4×3 mini-month cards with density heatmap (4 transparency levels). Click to navigate to month view. |
| `CardMinimal.ts` | Minimal card style — `GaugeOdometer` countdown, zodiac, constellation, milestone badge. |
| `CardPoker.ts` | Poker card style — `GaugeSpeedometer` (270° arc SVG), suit symbols, same zodiac/constellation/milestone info. |
| `DatePicker.ts` | Calendar widget for date selection in modal, Gregorian/Lunar mode toggle. |
| `StatsBar.ts` | Summary chips: total, today, 30-day count (respects active FilterBar). |
| `GaugeOdometer.ts` | 3-digit digital odometer for countdown days. |
| `GaugeSpeedometer.ts` | 270° arc SVG speedometer gauge. |

### Calendar types

- `gregorian` — Standard solar calendar
- `lunar` — Chinese lunar calendar, converted via the `lunar` npm package (`toGregorian`)
- `lunar-leap` — Lunar leap month (闰月)

All `toGregorian()` calls are wrapped in try/catch — invalid lunar dates (e.g., leap month in a year without one) return `null`.

### Notification system (v2.2)

Three channels, all deduped via `NotificationState` in `data.json`:
1. **Obsidian Notice** — once per day (by `lastNotifiedDate`)
2. **OS Notification** — desktop-only, gated by `enableOSNotification`
3. **Advance reminders** — 1/3/7 days before, deduped per `(entryId, days)` pair

Ribbon badge: red dot with count on cake icon, updated every 60 seconds.

### Markdown table format (v2.2)

```
| 名字 | 月份 | 日期 | 历法 | 出生年 | 备注 | 置顶 | 排序 | 分组 |
```

9 columns (added `分组`). Old 8-column files are backwards compatible.

### Release workflow

Pushing a `*.*.*` tag triggers `.github/workflows/release.yml`, which builds the plugin and creates a GitHub Release with `main.js`, `manifest.json`, and `styles.css`.
