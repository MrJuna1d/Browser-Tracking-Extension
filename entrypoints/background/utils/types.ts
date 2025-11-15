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

export interface BackgroundState {
  isTracking: boolean;
  navigationHistory: NavigationEntry[];
  activeTabs: Map<number, TabSession>;
  denyList: string[];
  previousUrls: Map<number, string>;
}
