import { browser } from 'wxt/browser';
import type { NavigationEntry, TabSession } from './types';
import { isUrlInDenyList } from './denyListUtils';
import { saveHistory } from './storageUtils';
import { captureWithDelay } from './screenshotUtils';

/**
 * Handle tab URL changes
 * @param tabId - Tab ID
 * @param changeInfo - Change information
 * @param tab - Tab object
 * @param previousUrls - Map of previous URLs per tab
 * @param navigationHistory - Navigation history array
 * @param denyList - Deny list array
 * @param isTracking - Whether tracking is active
 */
export async function handleTabUpdate(
  tabId: number,
  changeInfo: any,
  tab: any,
  previousUrls: Map<number, string>,
  navigationHistory: NavigationEntry[],
  denyList: string[],
  isTracking: boolean
): Promise<void> {
  if (!isTracking) return;
  
  // Only process when URL changes and page has finished loading
  if (changeInfo.status === 'complete' && tab.url) {
    const currentUrl = tab.url;
    const previousUrl = previousUrls.get(tabId);
    
    // Skip if URL hasn't actually changed
    if (previousUrl === currentUrl) return;
    
    // Check if URL is in deny list
    if (isUrlInDenyList(currentUrl, denyList)) {
      console.log('🚫 URL in deny list, skipping URL change tracking:', currentUrl);
      previousUrls.set(tabId, currentUrl);
      return;
    }
    
    console.log('Tab URL changed:', { 
      tabId, 
      from: previousUrl || 'new tab', 
      to: currentUrl,
      timestamp: new Date().toISOString()
    });
    
    try {
      // Capture screenshot with delay for page to render
      const screenshot = await captureWithDelay(tab.windowId!, 500);
      
      const entry: NavigationEntry = {
        timestamp: Date.now(),
        fromUrl: previousUrl || 'Direct Navigation',
        toUrl: currentUrl,
        linkText: 'URL Change',
        linkHref: currentUrl,
        type: 'navigation',
        screenshot: screenshot
      };
      
      navigationHistory.push(entry);
      await saveHistory(navigationHistory);
      
      // Update previous URL
      previousUrls.set(tabId, currentUrl);
      
      // Notify popup if it's open
      browser.runtime.sendMessage({
        type: 'NAVIGATION_UPDATE',
        history: navigationHistory
      }).catch(() => {});
      
      console.log('Recorded URL change with screenshot:', entry);
    } catch (error) {
      console.error('Failed to capture screenshot for URL change:', error);
      
      // Save entry without screenshot
      const entry: NavigationEntry = {
        timestamp: Date.now(),
        fromUrl: previousUrl || 'Direct Navigation',
        toUrl: currentUrl,
        linkText: 'URL Change',
        linkHref: currentUrl,
        type: 'navigation'
      };
      
      navigationHistory.push(entry);
      await saveHistory(navigationHistory);
      
      // Update previous URL
      previousUrls.set(tabId, currentUrl);
      
      browser.runtime.sendMessage({
        type: 'NAVIGATION_UPDATE',
        history: navigationHistory
      }).catch(() => {});
    }
  }
}

/**
 * Handle tab creation
 * @param tab - Newly created tab
 * @param activeTabs - Map of active tab sessions
 * @param isTracking - Whether tracking is active
 */
export function handleTabCreated(
  tab: any,
  activeTabs: Map<number, TabSession>,
  isTracking: boolean
): void {
  if (!isTracking || !tab.id) return;
  
  const tabSession: TabSession = {
    tabId: tab.id,
    url: tab.url || tab.pendingUrl || 'about:blank',
    title: tab.title || 'New Tab',
    openTime: Date.now(),
    windowId: tab.windowId
  };
  
  activeTabs.set(tab.id, tabSession);
  
  console.log('Tab opened:', {
    tabId: tab.id,
    url: tabSession.url,
    title: tabSession.title,
    time: new Date(tabSession.openTime).toISOString()
  });
}

/**
 * Update tab session information
 * @param tabId - Tab ID
 * @param changeInfo - Change information
 * @param tab - Tab object
 * @param activeTabs - Map of active tab sessions
 * @param isTracking - Whether tracking is active
 */
export function updateTabSession(
  tabId: number,
  changeInfo: any,
  tab: any,
  activeTabs: Map<number, TabSession>,
  isTracking: boolean
): void {
  if (!isTracking) return;
  
  const session = activeTabs.get(tabId);
  if (session) {
    if (changeInfo.url) {
      session.url = changeInfo.url;
    }
    if (changeInfo.title) {
      session.title = changeInfo.title;
    }
  } else if (tab.id) {
    // Tab wasn't tracked before (might have been opened before tracking started)
    const newSession: TabSession = {
      tabId: tab.id,
      url: tab.url || 'about:blank',
      title: tab.title || 'Unknown',
      openTime: Date.now(),
      windowId: tab.windowId
    };
    activeTabs.set(tab.id, newSession);
  }
}

/**
 * Handle tab removal
 * @param tabId - Tab ID
 * @param previousUrls - Map of previous URLs per tab
 * @param activeTabs - Map of active tab sessions
 * @param navigationHistory - Navigation history array
 * @param isTracking - Whether tracking is active
 */
export async function handleTabRemoved(
  tabId: number,
  previousUrls: Map<number, string>,
  activeTabs: Map<number, TabSession>,
  navigationHistory: NavigationEntry[],
  isTracking: boolean
): Promise<void> {
  previousUrls.delete(tabId);
  
  if (!isTracking) return;
  
  const session = activeTabs.get(tabId);
  if (session) {
    const closeTime = Date.now();
    const duration = closeTime - session.openTime;
    
    console.log('Tab closed:', {
      tabId,
      url: session.url,
      title: session.title,
      openTime: new Date(session.openTime).toISOString(),
      closeTime: new Date(closeTime).toISOString(),
      duration: `${Math.floor(duration / 1000)}s`
    });
    
    // Create a tab session entry
    const entry: NavigationEntry = {
      timestamp: session.openTime,
      fromUrl: session.url,
      toUrl: session.url,
      type: 'tab',
      tabId: tabId,
      tabOpenTime: session.openTime,
      tabCloseTime: closeTime,
      tabDuration: duration,
      tabTitle: session.title,
      tabUrl: session.url,
      linkText: `Tab: ${session.title}`,
      linkHref: session.url
    };
    
    navigationHistory.push(entry);
    await saveHistory(navigationHistory);
    
    // Notify popup if it's open
    browser.runtime.sendMessage({
      type: 'NAVIGATION_UPDATE',
      history: navigationHistory
    }).catch(() => {});
    
    // Remove from active tabs
    activeTabs.delete(tabId);
  }
}

/**
 * Capture all currently open tabs when tracking starts
 * @param activeTabs - Map of active tab sessions
 */
export async function captureOpenTabs(activeTabs: Map<number, TabSession>): Promise<void> {
  const tabs = await browser.tabs.query({});
  tabs.forEach((tab) => {
    if (tab.id && !activeTabs.has(tab.id)) {
      const session: TabSession = {
        tabId: tab.id,
        url: tab.url || 'about:blank',
        title: tab.title || 'Unknown',
        openTime: Date.now(),
        windowId: tab.windowId
      };
      activeTabs.set(tab.id, session);
      console.log('Tracking existing tab:', session);
    }
  });
}

/**
 * Record all open tabs when tracking stops
 * @param activeTabs - Map of active tab sessions
 * @param navigationHistory - Navigation history array
 */
export async function recordOpenTabs(
  activeTabs: Map<number, TabSession>,
  navigationHistory: NavigationEntry[]
): Promise<void> {
  activeTabs.forEach(async (session, tabId) => {
    const closeTime = Date.now();
    const duration = closeTime - session.openTime;
    
    const entry: NavigationEntry = {
      timestamp: session.openTime,
      fromUrl: session.url,
      toUrl: session.url,
      type: 'tab',
      tabId: tabId,
      tabOpenTime: session.openTime,
      tabCloseTime: closeTime,
      tabDuration: duration,
      tabTitle: session.title,
      tabUrl: session.url,
      linkText: `Tab: ${session.title} (still open)`,
      linkHref: session.url
    };
    
    navigationHistory.push(entry);
  });
  
  if (activeTabs.size > 0) {
    await saveHistory(navigationHistory);
    browser.runtime.sendMessage({
      type: 'NAVIGATION_UPDATE',
      history: navigationHistory
    }).catch(() => {});
  }
  
  activeTabs.clear();
}
