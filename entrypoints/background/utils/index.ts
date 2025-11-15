// Type exports
export type { NavigationEntry, TabSession, BackgroundState } from './types';

// Deny list utilities
export { isUrlInDenyList, normalizeDomain } from './denyListUtils';

// Offscreen utilities
export { ensureOffscreenDocument } from './offscreenUtils';

// Storage utilities
export {
  loadState,
  saveTrackingState,
  saveHistory,
  saveDenyList,
  clearHistory,
  saveActiveTabs,
  savePreviousUrls,
} from './storageUtils';

// Screenshot utilities
export {
  captureVisibleTab,
  captureWithHighlight,
  captureWithDelay
} from './screenshotUtils';

// Tab handlers
export {
  handleTabUpdate,
  handleTabCreated,
  updateTabSession,
  handleTabRemoved,
  captureOpenTabs,
  recordOpenTabs
} from './tabHandlers';

// Message handlers
export {
  handleStartTracking,
  handleStopTracking,
  handleClearHistory,
  handleGetTrackingState,
  handleUpdateDenyList,
  handleLinkClicked,
  handleInputCommitted,
  handleClickTracked
} from './messageHandlers';
