# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Watch mode — rebuild main.js on every file change
npm run build        # Production build — single rebuild, no sourcemap
```

There are no tests or linter configured.

## Architecture

This is an **Obsidian plugin** that tracks friends' birthdays (Gregorian and Lunar calendar) with a countdown dashboard. It targets Obsidian v0.15.0+, ES2018, and bundles to a single CommonJS file (`main.js`). The build uses **esbuild** with tree-shaking; Obsidian APIs (`obsidian`, `electron`, CodeMirror packages) are marked as external.

### Data flow

```
生日.md (Markdown table)  ←→  BirthdayPlugin  ←→  BirthdayDashboardView
                                    ↕
                            BirthdaySettingTab
```

- **Storage**: All birthday data lives in a user-configurable Markdown file (default `生日.md`) as a table under the `## 生日记录` heading. The plugin reads/parses this table on startup and writes back to it on every mutation. The `birthdayFilePath` setting is stored in Obsidian's `data.json`.
- **Reactivity**: The vault `modify` event triggers a view refresh when the birthday file changes externally. A 60-second interval keeps countdowns current.

### Source structure

| File | Role |
|---|---|
| `src/main.ts` | Plugin entry point. Registers the custom view, ribbon icon, command, settings tab, and file-change watcher. Contains the Markdown table parser (`parseBirthdayTable`) and serializer (`generateBirthdayTable`). |
| `src/types.ts` | Data types (`BirthdayEntry`, `BirthdayPluginSettings`), defaults, and option constants. |
| `src/views.ts` | `BirthdayDashboardView` (extends `ItemView`) — the main dashboard UI. Renders header with view-mode toggle, stats bar, and either card or list layout. Handles add/edit/delete/pin actions. |
| `src/settings.ts` | `BirthdaySettingTab` (extends `PluginSettingTab`) — settings panel with file path and card style dropdowns. |
| `src/modal.ts` | `BirthdayEditModal` — modal for adding/editing a single birthday entry. Delegates date picking to the DatePicker component. |
| `src/utils.ts` | Pure functions for date math (`getDaysUntilNextBirthday`, `getAge`), Chinese date formatting, sorting, and countdown labels. Depends on the `lunar` npm package for lunar→Gregorian conversion. |

### Components (`src/components/`)

Each component is a standalone render function (no framework — raw DOM manipulation):

| Component | Purpose |
|---|---|
| `DatePicker.ts` | Full calendar widget with Gregorian/Lunar mode toggle, month navigation, and day grid. Emits results via `onChange` callback. |
| `StatsBar.ts` | Summary chips: total records, today's birthdays, 30-day upcoming count. |
| `CardMinimal.ts` | Card rendering in "minimal" style — uses `GaugeOdometer` for the countdown display. |
| `CardPoker.ts` | Card rendering in "poker" style — uses `GaugeSpeedometer` (270° arc SVG) and suit symbols. |
| `GaugeOdometer.ts` | 3-digit digital odometer display for countdown days. |
| `GaugeSpeedometer.ts` | 270° arc SVG speedometer gauge. |

### Calendar types

- `gregorian` — Standard solar calendar
- `lunar` — Chinese lunar calendar, converted via the `lunar` npm package (`toGregorian`)
- `lunar-leap` — Lunar leap month (闰月)

The `lunar` library's `toGregorian()` can throw for invalid dates (e.g., leap month 6 in a year without one), so all call sites catch and return `null`.

### Release workflow

Pushing a `*.*.*` tag triggers `.github/workflows/release.yml`, which builds the plugin and creates a GitHub Release with `main.js`, `manifest.json`, and `styles.css` — the three files Obsidian needs to load the plugin.
