import { browser } from 'wxt/browser';
import { ensureOffscreenDocument } from './offscreenUtils';

/**
 * Capture a screenshot of the visible tab
 * @param windowId - Window ID containing the tab (optional)
 * @returns Promise resolving to base64 screenshot data URL
 */
export async function captureVisibleTab(windowId?: number): Promise<string> {
  // Use JPEG format with quality 85 for better compression (50-70% smaller than PNG)
  const options = { format: 'jpeg' as const, quality: 85 };
  
  if (windowId !== undefined) {
    return await browser.tabs.captureVisibleTab(windowId, options);
  }
  return await browser.tabs.captureVisibleTab(options);
}

/**
 * Capture a screenshot with a click highlight
 * @param windowId - Window ID containing the tab
 * @param clickData - Click position and element data
 * @returns Promise resolving to base64 screenshot with highlight
 */
export async function captureWithHighlight(
  windowId: number,
  clickData: {
    clickX: number;
    clickY: number;
    elementBox?: DOMRect;
    devicePixelRatio?: number;
    viewportWidth?: number;
    viewportHeight?: number;
  }
): Promise<string> {
  // Capture the base screenshot with JPEG compression
  const screenshot = await browser.tabs.captureVisibleTab(windowId, { 
    format: 'jpeg' as const, 
    quality: 85 
  });
  
  // Create or get offscreen document for canvas operations
  await ensureOffscreenDocument();
  
  // Send screenshot to offscreen document for highlight drawing
  const response = await browser.runtime.sendMessage({
    type: 'DRAW_HIGHLIGHT',
    dataUrl: screenshot,
    ...clickData
  });
  
  if (!response.success) {
    throw new Error(response.error);
  }
  
  return response.screenshot;
}

/**
 * Capture a screenshot with a delay
 * @param windowId - Window ID containing the tab
 * @param delayMs - Delay in milliseconds before capture
 * @returns Promise resolving to base64 screenshot
 */
export async function captureWithDelay(windowId: number, delayMs: number): Promise<string> {
  await new Promise(resolve => setTimeout(resolve, delayMs));
  return await captureVisibleTab(windowId);
}
