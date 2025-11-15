import { browser } from 'wxt/browser';
import { storage } from '#imports';

interface NavigationEntry {
  timestamp: number;
  fromUrl: string;
  toUrl: string;
  linkText?: string;
  linkHref?: string;
  screenshot?: string; // Base64 encoded screenshot
  type?: 'navigation' | 'input' | 'click' | 'tab'; // Entry type
  inputValue?: string; // Text that was entered
  inputType?: string; // Type of input (text, email, textarea, etc.)
  inputLabel?: string; // Label or placeholder of the input
  inputSelector?: string; // CSS selector to identify the input
  clickX?: number; // X coordinate of click
  clickY?: number; // Y coordinate of click
  clickElement?: string; // Description of clicked element
  clickSelector?: string; // CSS selector of clicked element
  // Tab tracking fields
  tabId?: number; // ID of the tab
  tabOpenTime?: number; // When the tab was opened
  tabCloseTime?: number; // When the tab was closed
  tabDuration?: number; // How long the tab was open (in milliseconds)
  tabTitle?: string; // Title of the tab
  tabUrl?: string; // URL of the tab
}

interface TabSession {
  tabId: number;
  url: string;
  title: string;
  openTime: number;
  windowId?: number;
}

let isTracking = false;
let navigationHistory: NavigationEntry[] = [];
let activeTabs = new Map<number, TabSession>(); // Track currently open tabs
let denyList: string[] = []; // List of domains to exclude from tracking

// Helper function to check if URL is in deny list
function isUrlInDenyList(url: string): boolean {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.replace(/^www\./, ''); // Remove www. prefix
    
    return denyList.some(deniedDomain => {
      // Check exact match or if hostname ends with denied domain (for subdomains)
      return hostname === deniedDomain || hostname.endsWith('.' + deniedDomain);
    });
  } catch (error) {
    return false;
  }
}

// Helper function to ensure offscreen document exists
async function ensureOffscreenDocument() {
  try {
    // For Chrome/Chromium browsers that support offscreen API
    const offscreenAPI = (browser as any).offscreen || (globalThis as any).chrome?.offscreen;
    
    if (!offscreenAPI) {
      console.warn('Offscreen API not available');
      return;
    }
    
    // Check if offscreen document already exists
    const contexts = await offscreenAPI.hasDocument?.();
    
    if (contexts) {
      return; // Already exists
    }
    
    // Create offscreen document
    await offscreenAPI.createDocument({
      url: 'offscreen/offscreen.html',
      reasons: ['BLOBS'], // Use BLOBS reason for canvas operations
      justification: 'Canvas operations for drawing highlights on screenshots'
    });
  } catch (error) {
    console.error('Error creating offscreen document:', error);
  }
}

export default defineBackground(() => {
  console.log('Link Tracker Background Script Loaded');

  // Load saved state on startup
  Promise.all([
    storage.getItem<boolean>('local:isTracking'),
    storage.getItem<NavigationEntry[]>('local:navigationHistory'),
    storage.getItem<string[]>('local:denyList')
  ]).then(([tracking, history, deny]) => {
    isTracking = tracking || false;
    navigationHistory = history || [];
    denyList = deny || [];
    console.log('Loaded state:', { isTracking, historyCount: navigationHistory.length, denyListCount: denyList.length });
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
    else if (message.type === 'UPDATE_DENY_LIST') {
      denyList = message.denyList || [];
      storage.setItem('local:denyList', denyList);
      console.log('Deny list updated:', denyList);
      sendResponse({ success: true });
    }
    else if (message.type === 'LINK_CLICKED') {
      // Check if URL is in deny list
      if (isUrlInDenyList(message.fromUrl) || isUrlInDenyList(message.toUrl)) {
        console.log('🚫 URL in deny list, skipping tracking:', message.toUrl);
        sendResponse({ success: false, reason: 'denied' });
        return true;
      }
      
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
      console.log('📝 Received INPUT_COMMITTED message:', message);
      
      // Check if URL is in deny list
      if (isUrlInDenyList(message.url)) {
        console.log('🚫 URL in deny list, skipping input tracking:', message.url);
        sendResponse({ success: false, reason: 'denied' });
        return true;
      }
      
      if (isTracking && sender.tab?.id) {
        // Capture screenshot of the page when input is committed
        (async () => {
          try {
            // Wait a moment for any UI updates to render
            await new Promise(resolve => setTimeout(resolve, 300));
            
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
            
            navigationHistory.push(entry);
            await storage.setItem('local:navigationHistory', navigationHistory);
            
            browser.runtime.sendMessage({
              type: 'NAVIGATION_UPDATE',
              history: navigationHistory
            }).catch(() => {});
          }
        })();
      } else {
        console.log('⚠️ Input not recorded - tracking off or no tab');
      }
      sendResponse({ success: true });
    }
    else if (message.type === 'CLICK_TRACKED') {
      // Check if URL is in deny list
      if (isUrlInDenyList(message.url)) {
        console.log('🚫 URL in deny list, skipping click tracking:', message.url);
        sendResponse({ success: false, reason: 'denied' });
        return true;
      }
      
      if (isTracking && sender.tab?.id) {
        // Capture screenshot immediately (no visible highlight)
        (async () => {
          try {
            const screenshot = await browser.tabs.captureVisibleTab(sender.tab!.windowId, { format: 'png' });
            
            // Create or get offscreen document for canvas operations
            await ensureOffscreenDocument();
            
            // Send screenshot to offscreen document for highlight drawing
            const response = await browser.runtime.sendMessage({
              type: 'DRAW_HIGHLIGHT',
              dataUrl: screenshot,
              clickX: message.clickX,
              clickY: message.clickY,
              elementBox: message.elementBox,
              devicePixelRatio: message.devicePixelRatio,
              viewportWidth: message.viewportWidth,
              viewportHeight: message.viewportHeight
            });
            
            if (!response.success) {
              throw new Error(response.error);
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
              screenshot: response.screenshot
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
          }
        })();
      }
      sendResponse({ success: true });
    }

    return true; // Keep the message channel open for async responses
  });

  // Track tab updates (URL changes)
  let previousUrls = new Map<number, string>(); // Track previous URL for each tab
  
  browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (!isTracking) return;
    
    // Only process when URL changes and page has finished loading
    if (changeInfo.status === 'complete' && tab.url) {
      const currentUrl = tab.url; // Store in const to satisfy TypeScript
      const previousUrl = previousUrls.get(tabId);
      
      // Skip if URL hasn't actually changed
      if (previousUrl === currentUrl) return;
      
      // Check if URL is in deny list
      if (isUrlInDenyList(currentUrl)) {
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
      
      // Capture screenshot of the new page
      (async () => {
        try {
          // Wait a moment for page to render
          await new Promise(resolve => setTimeout(resolve, 500));
          
          const screenshot = await browser.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
          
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
          await storage.setItem('local:navigationHistory', navigationHistory);
          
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
          await storage.setItem('local:navigationHistory', navigationHistory);
          
          // Update previous URL
          previousUrls.set(tabId, currentUrl);
          
          browser.runtime.sendMessage({
            type: 'NAVIGATION_UPDATE',
            history: navigationHistory
          }).catch(() => {});
        }
      })();
    }
  });
  
  // Track when tabs are created/opened
  browser.tabs.onCreated.addListener((tab) => {
    if (!isTracking) return;
    
    const tabSession: TabSession = {
      tabId: tab.id!,
      url: tab.url || tab.pendingUrl || 'about:blank',
      title: tab.title || 'New Tab',
      openTime: Date.now(),
      windowId: tab.windowId
    };
    
    activeTabs.set(tab.id!, tabSession);
    
    console.log('Tab opened:', {
      tabId: tab.id,
      url: tabSession.url,
      title: tabSession.title,
      time: new Date(tabSession.openTime).toISOString()
    });
  });
  
  // Update tab info when it gets a URL/title
  browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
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
  });
  
  // Track when tabs are closed
  browser.tabs.onRemoved.addListener(async (tabId, removeInfo) => {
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
      await storage.setItem('local:navigationHistory', navigationHistory);
      
      // Notify popup if it's open
      browser.runtime.sendMessage({
        type: 'NAVIGATION_UPDATE',
        history: navigationHistory
      }).catch(() => {});
      
      // Remove from active tabs
      activeTabs.delete(tabId);
    }
  });
  
  // When tracking starts, capture all currently open tabs
  browser.runtime.onMessage.addListener((message) => {
    if (message.type === 'START_TRACKING') {
      // Get all currently open tabs
      browser.tabs.query({}).then((tabs) => {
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
      });
    } else if (message.type === 'STOP_TRACKING') {
      // Optionally: Record all open tabs when tracking stops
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
        storage.setItem('local:navigationHistory', navigationHistory);
        browser.runtime.sendMessage({
          type: 'NAVIGATION_UPDATE',
          history: navigationHistory
        }).catch(() => {});
      }
      
      activeTabs.clear();
    }
  });
});
