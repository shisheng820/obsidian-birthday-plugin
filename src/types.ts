export interface BirthdayEntry {
  id: string;
  name: string;
  birthYear?: number;
  month: number;
  day: number;
  calendarType: 'gregorian' | 'lunar';
  notes: string;
  createdAt: number;
}

export interface BirthdayPluginSettings {
  birthdays: BirthdayEntry[];
}

export const DEFAULT_SETTINGS: BirthdayPluginSettings = {
  birthdays: [],
};

export const VIEW_TYPE_BIRTHDAY = "birthday-view";

export const CALENDAR_TYPE_OPTIONS: { value: BirthdayEntry['calendarType']; label: string }[] = [
  { value: 'gregorian', label: '公历' },
  { value: 'lunar', label: '农历' },
];
