import { browser } from 'wxt/browser';
import {
  type NavigationEntry,
  type TabSession,
  loadState,
  handleStartTracking,
  handleStopTracking,
  handleClearHistory,
  handleGetTrackingState,
  handleUpdateDenyList,
  handleLinkClicked,
  handleInputCommitted,
  handleClickTracked,
  handleTabUpdate,
  handleTabCreated,
  updateTabSession,
  handleTabRemoved
} from './background/utils';

// Background state
let isTracking = false;
let navigationHistory: NavigationEntry[] = [];
let activeTabs = new Map<number, TabSession>();
let denyList: string[] = [];
let previousUrls = new Map<number, string>();

export default defineBackground(() => {
  console.log('Link Tracker Background Script Loaded');

  // Load saved state on startup
  loadState().then((state) => {
    isTracking = state.isTracking;
    navigationHistory = state.navigationHistory;
    denyList = state.denyList;
    activeTabs = state.activeTabs;
    previousUrls = state.previousUrls;
    console.log('Loaded state:', { 
      isTracking, 
      historyCount: navigationHistory.length, 
      denyListCount: denyList.length 
    });
  });

  // Listen for messages from popup and content scripts
  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('Background received message:', message);

    const state = {
      isTracking,
      navigationHistory,
      activeTabs,
      denyList
    };

    if (message.type === 'START_TRACKING') {
      handleStartTracking(state, sendResponse);
      isTracking = state.isTracking;
    } 
    else if (message.type === 'STOP_TRACKING') {
      handleStopTracking(state, sendResponse);
      isTracking = state.isTracking;
    } 
    else if (message.type === 'CLEAR_HISTORY') {
      handleClearHistory(state, sendResponse);
      navigationHistory = state.navigationHistory;
    }
    else if (message.type === 'GET_TRACKING_STATE') {
      handleGetTrackingState(isTracking, sendResponse);
    }
    else if (message.type === 'UPDATE_DENY_LIST') {
      handleUpdateDenyList(message, state, sendResponse);
      denyList = state.denyList;
    }
    else if (message.type === 'LINK_CLICKED') {
      handleLinkClicked(message, sender, state, sendResponse);
    }
    else if (message.type === 'INPUT_COMMITTED') {
      handleInputCommitted(message, sender, state, sendResponse);
    }
    else if (message.type === 'CLICK_TRACKED') {
      handleClickTracked(message, sender, state, sendResponse);
    }

    return true; // Keep the message channel open for async responses
  });

  // Track tab updates (URL changes)
  browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    // Handle URL changes
    handleTabUpdate(tabId, changeInfo, tab, previousUrls, navigationHistory, denyList, isTracking);
    
    // Update tab session info
    updateTabSession(tabId, changeInfo, tab, activeTabs, isTracking);
  });
  
  // Track when tabs are created/opened
  browser.tabs.onCreated.addListener((tab) => {
    handleTabCreated(tab, activeTabs, isTracking);
  });
  
  // Track when tabs are closed
  browser.tabs.onRemoved.addListener(async (tabId, removeInfo) => {
    await handleTabRemoved(tabId, previousUrls, activeTabs, navigationHistory, isTracking);
  });
});