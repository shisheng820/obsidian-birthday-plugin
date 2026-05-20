export interface BirthdayEntry {
  id: string;
  name: string;
  birthYear?: number;
  month: number;
  day: number;
  calendarType: 'gregorian' | 'lunar';
  notes: string;
  createdAt: number;
  pinned?: boolean;
}

export interface BirthdayPluginSettings {
  birthdayFilePath: string;
}

export const DEFAULT_SETTINGS: BirthdayPluginSettings = {
  birthdayFilePath: '生日.md',
};

export const VIEW_TYPE_BIRTHDAY = 'birthday-dashboard';

export const CALENDAR_TYPE_OPTIONS: { value: BirthdayEntry['calendarType']; label: string }[] = [
  { value: 'gregorian', label: '公历' },
  { value: 'lunar', label: '农历' },
];
