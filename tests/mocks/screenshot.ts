import { vi } from 'vitest';

/**
 * Deterministic fake screenshot data URL
 */
export const FAKE_SCREENSHOT = 'data:image/png;base64,FAKE_SCREENSHOT';

/**
 * Mock for captureVisibleTab function
 * Always returns the deterministic fake screenshot
 */
export const mockCaptureVisibleTab = vi.fn().mockResolvedValue(FAKE_SCREENSHOT);

/**
 * Mock for captureWithHighlight function
 * Returns the fake screenshot with highlight data
 */
export const mockCaptureWithHighlight = vi.fn().mockResolvedValue(FAKE_SCREENSHOT);

/**
 * Mock for captureWithDelay function
 */
export const mockCaptureWithDelay = vi.fn().mockResolvedValue(FAKE_SCREENSHOT);

/**
 * Reset all screenshot mocks
 */
export const resetScreenshotMocks = () => {
  mockCaptureVisibleTab.mockClear();
  mockCaptureWithHighlight.mockClear();
  mockCaptureWithDelay.mockClear();
};
