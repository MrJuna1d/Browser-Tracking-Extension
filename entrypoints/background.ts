import { browser } from 'wxt/browser';
import { storage } from '#imports';

interface NavigationEntry {
  timestamp: number;
  fromUrl: string;
  toUrl: string;
  linkText?: string;
  linkHref?: string;
  screenshot?: string; // Base64 encoded screenshot
  type?: 'navigation' | 'input' | 'click'; // Entry type
  inputValue?: string; // Text that was entered
  inputType?: string; // Type of input (text, email, textarea, etc.)
  inputLabel?: string; // Label or placeholder of the input
  inputSelector?: string; // CSS selector to identify the input
  clickX?: number; // X coordinate of click
  clickY?: number; // Y coordinate of click
  clickElement?: string; // Description of clicked element
  clickSelector?: string; // CSS selector of clicked element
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
      if (isTracking && sender.tab?.id) {
        // Capture screenshot of the CURRENT page (before navigation) immediately
        (async () => {
          try {
            const screenshot = await browser.tabs.captureVisibleTab(sender.tab!.windowId, { format: 'png' });
            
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
        })();
      }
      sendResponse({ success: true });
    }
    else if (message.type === 'INPUT_COMMITTED') {
      if (isTracking && sender.tab?.id) {
        // Capture screenshot of the page when input is committed
        (async () => {
          try {
            const screenshot = await browser.tabs.captureVisibleTab(sender.tab!.windowId, { format: 'png' });
            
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
            
            navigationHistory.push(entry);
            await storage.setItem('local:navigationHistory', navigationHistory);
            
            // Notify popup if it's open
            browser.runtime.sendMessage({
              type: 'NAVIGATION_UPDATE',
              history: navigationHistory
            }).catch(() => {});
            
            console.log('Recorded input with screenshot:', entry);
          } catch (error) {
            console.error('Failed to capture screenshot for input:', error);
            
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
            
            navigationHistory.push(entry);
            await storage.setItem('local:navigationHistory', navigationHistory);
            
            browser.runtime.sendMessage({
              type: 'NAVIGATION_UPDATE',
              history: navigationHistory
            }).catch(() => {});
          }
        })();
      }
      sendResponse({ success: true });
    }
    else if (message.type === 'CLICK_TRACKED') {
      if (isTracking && sender.tab?.id) {
        // Capture screenshot with the highlight visible
        (async () => {
          try {
            // Wait a moment for the highlight to render
            await new Promise(resolve => setTimeout(resolve, 100));
            
            const screenshot = await browser.tabs.captureVisibleTab(sender.tab!.windowId, { format: 'png' });
            
            // Tell content script to remove the highlight
            if (sender.tab?.id) {
              browser.tabs.sendMessage(sender.tab.id, {
                type: 'REMOVE_HIGHLIGHT',
                highlightId: message.highlightId
              }).catch(() => {});
            }
            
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
            
            navigationHistory.push(entry);
            await storage.setItem('local:navigationHistory', navigationHistory);
            
            // Notify popup if it's open
            browser.runtime.sendMessage({
              type: 'NAVIGATION_UPDATE',
              history: navigationHistory
            }).catch(() => {});
            
            console.log('Recorded click with screenshot:', entry);
          } catch (error) {
            console.error('Failed to capture screenshot for click:', error);
            
            // Tell content script to remove the highlight anyway
            if (sender.tab?.id) {
              browser.tabs.sendMessage(sender.tab.id!, {
                type: 'REMOVE_HIGHLIGHT',
                highlightId: message.highlightId
              }).catch(() => {});
            }
            
            // Save entry without screenshot
            const entry: NavigationEntry = {
              timestamp: Date.now(),
              fromUrl: message.url,
              toUrl: message.url,
              type: 'click',
              clickX: message.clickX,
              clickY: message.clickY,
              clickElement: message.clickElement,
              clickSelector: message.clickSelector
            };
            
            navigationHistory.push(entry);
            await storage.setItem('local:navigationHistory', navigationHistory);
            
            browser.runtime.sendMessage({
              type: 'NAVIGATION_UPDATE',
              history: navigationHistory
            }).catch(() => {});
          }
        })();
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
