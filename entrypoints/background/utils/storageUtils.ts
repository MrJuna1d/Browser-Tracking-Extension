import { storage } from '#imports';
import type { NavigationEntry, BackgroundState } from './types';

/**
 * Load the complete background state from storage
 * @returns Promise resolving to the background state
 */
export async function loadState(): Promise<BackgroundState> {
  const [tracking, history, deny] = await Promise.all([
    storage.getItem<boolean>('local:isTracking'),
    storage.getItem<NavigationEntry[]>('local:navigationHistory'),
    storage.getItem<string[]>('local:denyList')
  ]);

  return {
    isTracking: tracking || false,
    navigationHistory: history || [],
    denyList: deny || [],
    activeTabs: new Map(),
    previousUrls: new Map()
  };
}

/**
 * Save tracking state to storage
 * @param isTracking - Current tracking state
 */
export async function saveTrackingState(isTracking: boolean): Promise<void> {
  await storage.setItem('local:isTracking', isTracking);
}

/**
 * Save navigation history to storage
 * @param history - Navigation history array
 */
export async function saveHistory(history: NavigationEntry[]): Promise<void> {
  await storage.setItem('local:navigationHistory', history);
}

/**
 * Save deny list to storage
 * @param denyList - Array of denied domains
 */
export async function saveDenyList(denyList: string[]): Promise<void> {
  await storage.setItem('local:denyList', denyList);
}

/**
 * Clear navigation history from storage
 */
export async function clearHistory(): Promise<void> {
  await storage.setItem('local:navigationHistory', []);
}
