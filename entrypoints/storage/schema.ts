import { storage } from '#imports';

export interface NavigationEntry {
  timestamp: number;
  fromUrl: string;
  toUrl: string;
  linkText?: string;
  linkHref?: string;
  screenshot?: string;
  type?: 'navigation' | 'input' | 'click' | 'tab';
  inputValue?: string;
  inputType?: string;
  inputLabel?: string;
  inputSelector?: string;
  clickX?: number;
  clickY?: number;
  clickElement?: string;
  clickSelector?: string;
  tabId?: number;
  tabOpenTime?: number;
  tabCloseTime?: number;
  tabDuration?: number;
  tabTitle?: string;
  tabUrl?: string;
}

export interface TabSession {
  tabId: number;
  url: string;
  title: string;
  openTime: number;
  windowId?: number;
}

export interface RecorderSettings {
  isTracking: boolean;
  denyList: string[];
  maxEntries: number;
}


export const navigationHistory = storage.defineItem<NavigationEntry[]>(
  'local:navigationHistory',
  {
    defaultValue: [],
    version: 1,
  }
);


export const isTracking = storage.defineItem<boolean>(
  'local:isTracking',
  {
    defaultValue: false,
    version: 1,
  }
);


export const denyList = storage.defineItem<string[]>(
  'local:denyList',
  {
    defaultValue: [],
    version: 1,
  }
);


export const activeTabs = storage.defineItem<TabSession[]>(
  'local:activeTabs',
  {
    defaultValue: [],
    version: 1,
  }
);


export const previousUrls = storage.defineItem<Record<number, string>>(
  'local:previousUrls',
  {
    defaultValue: {},
    version: 1,
  }
);
