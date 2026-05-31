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
  group?: string;  // v2.2: 分组标签
}

export interface BirthdayPluginSettings {
  birthdayFilePath: string;
  viewMode: 'list' | 'card' | 'month' | 'year';
  cardStyle: 'minimal' | 'poker';
  enableOSNotification: boolean;
  notificationAdvanceDays: number[];
  enableRibbonBadge: boolean;
  celebrationEffects: boolean;
  groupOrder: string[];
}

export const DEFAULT_SETTINGS: BirthdayPluginSettings = {
  birthdayFilePath: '生日.md',
  viewMode: 'card',
  cardStyle: 'minimal',
  enableOSNotification: false,
  notificationAdvanceDays: [],
  enableRibbonBadge: true,
  celebrationEffects: true,
  groupOrder: [],
};

export interface NotificationState {
  lastNotifiedDate: string;
  lastAdvanceNotified: Record<string, number>;
}

export const DEFAULT_NOTIFICATION_STATE: NotificationState = {
  lastNotifiedDate: '',
  lastAdvanceNotified: {},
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
