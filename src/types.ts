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
  pinOrder?: number;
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
