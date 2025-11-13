import { browser } from 'wxt/browser';
import { storage } from '#imports';

interface NavigationEntry {
  timestamp: number;
  fromUrl: string;
  toUrl: string;
  linkText?: string;
  linkHref?: string;
  screenshot?: string; // Base64 encoded screenshot
}

let isTracking = false;
let navigationHistory: NavigationEntry[] = [];

export default defineBackground(() => {
  console.log('Link Tracker Background Script Loaded');

  // Load saved state on startup
  Promise.all([
    storage.getItem<boolean>('local:isTracking'),
    storage.getItem<NavigationEntry[]>('local:navigationHistory')
  ]).then(([tracking, history]) => {
    isTracking = tracking || false;
    navigationHistory = history || [];
    console.log('Loaded state:', { isTracking, historyCount: navigationHistory.length });
  });

  // Listen for messages from popup and content scripts
  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('Background received message:', message);

    if (message.type === 'START_TRACKING') {
      isTracking = true;
      storage.setItem('local:isTracking', true);
      
      // Notify all tabs
      browser.tabs.query({}).then(tabs => {
        tabs.forEach(tab => {
          if (tab.id) {
            browser.tabs.sendMessage(tab.id, { type: 'TRACKING_STARTED' }).catch(() => {});
          }
        });
      });
      
      sendResponse({ success: true });
    } 
    else if (message.type === 'STOP_TRACKING') {
      isTracking = false;
      storage.setItem('local:isTracking', false);
      
      // Notify all tabs
      browser.tabs.query({}).then(tabs => {
        tabs.forEach(tab => {
          if (tab.id) {
            browser.tabs.sendMessage(tab.id, { type: 'TRACKING_STOPPED' }).catch(() => {});
          }
        });
      });
      
      sendResponse({ success: true });
    } 
    else if (message.type === 'CLEAR_HISTORY') {
      navigationHistory = [];
      storage.setItem('local:navigationHistory', []);
      sendResponse({ success: true });
    }
    else if (message.type === 'GET_TRACKING_STATE') {
      sendResponse({ isTracking });
    }
    else if (message.type === 'LINK_CLICKED') {
      if (isTracking && message.tabId) {
        // Capture screenshot of the destination page after a short delay
        setTimeout(async () => {
          try {
            const screenshot = await browser.tabs.captureVisibleTab({ format: 'png' });
            
            const entry: NavigationEntry = {
              timestamp: Date.now(),
              fromUrl: message.fromUrl,
              toUrl: message.toUrl,
              linkText: message.linkText,
              linkHref: message.linkHref,
              screenshot: screenshot
            };
            
            navigationHistory.push(entry);
            await storage.setItem('local:navigationHistory', navigationHistory);
            
            // Notify popup if it's open
            browser.runtime.sendMessage({
              type: 'NAVIGATION_UPDATE',
              history: navigationHistory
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
            
            navigationHistory.push(entry);
            await storage.setItem('local:navigationHistory', navigationHistory);
            
            browser.runtime.sendMessage({
              type: 'NAVIGATION_UPDATE',
              history: navigationHistory
            }).catch(() => {});
          }
        }, 1500); // Wait 1.5 seconds for page to load
      }
      sendResponse({ success: true });
    }

    return true; // Keep the message channel open for async responses
  });

  // Track tab updates (URL changes)
  browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (isTracking && changeInfo.url && tab.url) {
      console.log('Tab updated:', { tabId, url: changeInfo.url });
    }
  });
});
