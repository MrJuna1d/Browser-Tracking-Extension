import {
  navigationHistory,
  isTracking as isTrackingStorage,
  denyList as denyListStorage,
  activeTabs as activeTabsStorage,
  previousUrls as previousUrlsStorage,
  type NavigationEntry,
  type TabSession,
} from '../../storage/schema';
import type { BackgroundState } from './types';

/**
 * Load the complete background state from storage
 * @returns Promise resolving to the background state
 */
export async function loadState(): Promise<BackgroundState> {
  const [tracking, history, deny, tabs, urls] = await Promise.all([
    isTrackingStorage.getValue(),
    navigationHistory.getValue(),
    denyListStorage.getValue(),
    activeTabsStorage.getValue(),
    previousUrlsStorage.getValue(),
  ]);

  // Convert arrays back to Maps for in-memory usage
  const activeTabsMap = new Map<number, TabSession>(
    tabs.map(tab => [tab.tabId, tab])
  );
  
  const previousUrlsMap = new Map<number, string>(
    Object.entries(urls).map(([key, value]) => [Number(key), value])
  );

  return {
    isTracking: tracking,
    navigationHistory: history,
    denyList: deny,
    activeTabs: activeTabsMap,
    previousUrls: previousUrlsMap,
  };
}

/**
 * Save tracking state to storage
 * @param isTracking - Current tracking state
 */
export async function saveTrackingState(isTracking: boolean): Promise<void> {
  await isTrackingStorage.setValue(isTracking);
}

/**
 * Save navigation history to storage
 * @param history - Navigation history array
 */
export async function saveHistory(history: NavigationEntry[]): Promise<void> {
  await navigationHistory.setValue(history);
}

/**
 * Save deny list to storage
 * @param denyList - Array of denied domains
 */
export async function saveDenyList(denyList: string[]): Promise<void> {
  await denyListStorage.setValue(denyList);
}

/**
 * Clear navigation history from storage
 */
export async function clearHistory(): Promise<void> {
  await navigationHistory.setValue([]);
}

/**
 * Save active tabs to storage
 * @param tabs - Map of active tabs
 */
export async function saveActiveTabs(tabs: Map<number, TabSession>): Promise<void> {
  const tabsArray = Array.from(tabs.values());
  await activeTabsStorage.setValue(tabsArray);
}

/**
 * Save previous URLs to storage
 * @param urls - Map of previous URLs by tab ID
 */
export async function savePreviousUrls(urls: Map<number, string>): Promise<void> {
  const urlsObject = Object.fromEntries(urls.entries());
  await previousUrlsStorage.setValue(urlsObject);
}
