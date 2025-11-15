import { browser } from 'wxt/browser';
import type { NavigationEntry } from './types';
import { isUrlInDenyList } from './denyListUtils';
import { saveHistory, saveTrackingState, saveDenyList } from './storageUtils';
import { captureVisibleTab, captureWithHighlight } from './screenshotUtils';
import { captureOpenTabs, recordOpenTabs } from './tabHandlers';

/**
 * Handle START_TRACKING message
 * @param state - Background state object
 * @param sendResponse - Response callback
 */
export function handleStartTracking(
  state: {
    isTracking: boolean;
    activeTabs: Map<number, any>;
  },
  sendResponse: (response: any) => void
): void {
  state.isTracking = true;
  saveTrackingState(true);
  
  // Notify all tabs
  browser.tabs.query({}).then(tabs => {
    tabs.forEach(tab => {
      if (tab.id) {
        browser.tabs.sendMessage(tab.id, { type: 'TRACKING_STARTED' }).catch(() => {});
      }
    });
  });
  
  // Capture all currently open tabs
  captureOpenTabs(state.activeTabs);
  
  sendResponse({ success: true });
}

/**
 * Handle STOP_TRACKING message
 * @param state - Background state object
 * @param sendResponse - Response callback
 */
export function handleStopTracking(
  state: {
    isTracking: boolean;
    activeTabs: Map<number, any>;
    navigationHistory: NavigationEntry[];
  },
  sendResponse: (response: any) => void
): void {
  state.isTracking = false;
  saveTrackingState(false);
  
  // Notify all tabs
  browser.tabs.query({}).then(tabs => {
    tabs.forEach(tab => {
      if (tab.id) {
        browser.tabs.sendMessage(tab.id, { type: 'TRACKING_STOPPED' }).catch(() => {});
      }
    });
  });
  
  // Record all open tabs
  recordOpenTabs(state.activeTabs, state.navigationHistory);
  
  sendResponse({ success: true });
}

/**
 * Handle CLEAR_HISTORY message
 * @param state - Background state object
 * @param sendResponse - Response callback
 */
export function handleClearHistory(
  state: { navigationHistory: NavigationEntry[] },
  sendResponse: (response: any) => void
): void {
  state.navigationHistory = [];
  saveHistory([]);
  sendResponse({ success: true });
}

/**
 * Handle GET_TRACKING_STATE message
 * @param isTracking - Current tracking state
 * @param sendResponse - Response callback
 */
export function handleGetTrackingState(
  isTracking: boolean,
  sendResponse: (response: any) => void
): void {
  sendResponse({ isTracking });
}

/**
 * Handle UPDATE_DENY_LIST message
 * @param message - Message object containing denyList
 * @param state - Background state object
 * @param sendResponse - Response callback
 */
export function handleUpdateDenyList(
  message: { denyList?: string[] },
  state: { denyList: string[] },
  sendResponse: (response: any) => void
): void {
  state.denyList = message.denyList || [];
  saveDenyList(state.denyList);
  console.log('Deny list updated:', state.denyList);
  sendResponse({ success: true });
}

/**
 * Handle LINK_CLICKED message
 * @param message - Message object containing link data
 * @param sender - Message sender
 * @param state - Background state object
 * @param sendResponse - Response callback
 */
export async function handleLinkClicked(
  message: {
    fromUrl: string;
    toUrl: string;
    linkText?: string;
    linkHref?: string;
  },
  sender: any,
  state: {
    isTracking: boolean;
    navigationHistory: NavigationEntry[];
    denyList: string[];
  },
  sendResponse: (response: any) => void
): Promise<void> {
  // Check if URL is in deny list
  if (isUrlInDenyList(message.fromUrl, state.denyList) || isUrlInDenyList(message.toUrl, state.denyList)) {
    console.log('🚫 URL in deny list, skipping tracking:', message.toUrl);
    sendResponse({ success: false, reason: 'denied' });
    return;
  }
  
  if (state.isTracking && sender.tab?.id) {
    try {
      const screenshot = await captureVisibleTab(sender.tab.windowId);
      
      const entry: NavigationEntry = {
        timestamp: Date.now(),
        fromUrl: message.fromUrl,
        toUrl: message.toUrl,
        linkText: message.linkText,
        linkHref: message.linkHref,
        screenshot: screenshot
      };
      
      state.navigationHistory.push(entry);
      await saveHistory(state.navigationHistory);
      
      // Notify popup if it's open
      browser.runtime.sendMessage({
        type: 'NAVIGATION_UPDATE',
        history: state.navigationHistory
      }).catch(() => {});
      
      console.log('Recorded navigation with screenshot:', entry);
    } catch (error) {
      console.error('Failed to capture screenshot:', error);
      
      // Save entry without screenshot
      const entry: NavigationEntry = {
        timestamp: Date.now(),
        fromUrl: message.fromUrl,
        toUrl: message.toUrl,
        linkText: message.linkText,
        linkHref: message.linkHref
      };
      
      state.navigationHistory.push(entry);
      await saveHistory(state.navigationHistory);
      
      browser.runtime.sendMessage({
        type: 'NAVIGATION_UPDATE',
        history: state.navigationHistory
      }).catch(() => {});
    }
  }
  sendResponse({ success: true });
}

/**
 * Handle INPUT_COMMITTED message
 * @param message - Message object containing input data
 * @param sender - Message sender
 * @param state - Background state object
 * @param sendResponse - Response callback
 */
export async function handleInputCommitted(
  message: {
    url: string;
    inputValue?: string;
    inputType?: string;
    inputLabel?: string;
    inputSelector?: string;
  },
  sender: any,
  state: {
    isTracking: boolean;
    navigationHistory: NavigationEntry[];
    denyList: string[];
  },
  sendResponse: (response: any) => void
): Promise<void> {
  console.log('📝 Received INPUT_COMMITTED message:', message);
  
  // Check if URL is in deny list
  if (isUrlInDenyList(message.url, state.denyList)) {
    console.log('🚫 URL in deny list, skipping input tracking:', message.url);
    sendResponse({ success: false, reason: 'denied' });
    return;
  }
  
  if (state.isTracking && sender.tab?.id) {
    try {
      // Wait a moment for any UI updates to render
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const screenshot = await captureVisibleTab(sender.tab.windowId);
      
      const entry: NavigationEntry = {
        timestamp: Date.now(),
        fromUrl: message.url,
        toUrl: message.url,
        type: 'input',
        inputValue: message.inputValue,
        inputType: message.inputType,
        inputLabel: message.inputLabel,
        inputSelector: message.inputSelector,
        screenshot: screenshot
      };
      
      state.navigationHistory.push(entry);
      await saveHistory(state.navigationHistory);
      
      // Notify popup if it's open
      browser.runtime.sendMessage({
        type: 'NAVIGATION_UPDATE',
        history: state.navigationHistory
      }).catch(() => {});
      
      console.log('✅ Recorded input with screenshot:', entry);
    } catch (error) {
      console.error('❌ Failed to capture screenshot for input:', error);
      
      // Save entry without screenshot
      const entry: NavigationEntry = {
        timestamp: Date.now(),
        fromUrl: message.url,
        toUrl: message.url,
        type: 'input',
        inputValue: message.inputValue,
        inputType: message.inputType,
        inputLabel: message.inputLabel,
        inputSelector: message.inputSelector
      };
      
      state.navigationHistory.push(entry);
      await saveHistory(state.navigationHistory);
      
      browser.runtime.sendMessage({
        type: 'NAVIGATION_UPDATE',
        history: state.navigationHistory
      }).catch(() => {});
    }
  } else {
    console.log('⚠️ Input not recorded - tracking off or no tab');
  }
  sendResponse({ success: true });
}

/**
 * Handle CLICK_TRACKED message
 * @param message - Message object containing click data
 * @param sender - Message sender
 * @param state - Background state object
 * @param sendResponse - Response callback
 */
export async function handleClickTracked(
  message: {
    url: string;
    clickX: number;
    clickY: number;
    clickElement?: string;
    clickSelector?: string;
    elementBox?: any;
    devicePixelRatio?: number;
    viewportWidth?: number;
    viewportHeight?: number;
  },
  sender: any,
  state: {
    isTracking: boolean;
    navigationHistory: NavigationEntry[];
    denyList: string[];
  },
  sendResponse: (response: any) => void
): Promise<void> {
  // Check if URL is in deny list
  if (isUrlInDenyList(message.url, state.denyList)) {
    console.log('🚫 URL in deny list, skipping click tracking:', message.url);
    sendResponse({ success: false, reason: 'denied' });
    return;
  }
  
  if (state.isTracking && sender.tab?.id) {
    try {
      const screenshot = await captureWithHighlight(sender.tab.windowId, {
        clickX: message.clickX,
        clickY: message.clickY,
        elementBox: message.elementBox,
        devicePixelRatio: message.devicePixelRatio,
        viewportWidth: message.viewportWidth,
        viewportHeight: message.viewportHeight
      });
      
      const entry: NavigationEntry = {
        timestamp: Date.now(),
        fromUrl: message.url,
        toUrl: message.url,
        type: 'click',
        clickX: message.clickX,
        clickY: message.clickY,
        clickElement: message.clickElement,
        clickSelector: message.clickSelector,
        screenshot: screenshot
      };
      
      state.navigationHistory.push(entry);
      await saveHistory(state.navigationHistory);
      
      // Notify popup if it's open
      browser.runtime.sendMessage({
        type: 'NAVIGATION_UPDATE',
        history: state.navigationHistory
      }).catch(() => {});
      
      console.log('Recorded click with screenshot:', entry);
    } catch (error) {
      console.error('Failed to capture screenshot for click:', error);
    }
  }
  sendResponse({ success: true });
}
