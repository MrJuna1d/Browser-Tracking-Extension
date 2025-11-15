# Click Tracking Fix

## Issue
After refactoring, mouse clicks were not being tracked in the browser extension.

## Root Cause
The `offscreenUtils.ts` file had incorrect offscreen document configuration:

### Before (Broken)
```typescript
export async function ensureOffscreenDocument(): Promise<void> {
  // @ts-ignore
  if (await chrome.offscreen.hasDocument()) {
    return;
  }

  // @ts-ignore
  await chrome.offscreen.createDocument({
    url: 'offscreen.html',                    // ❌ Wrong path
    reasons: ['DISPLAY_MEDIA'],               // ❌ Wrong reason
    justification: 'Capture screenshots of tabs'
  });
}
```

**Problems:**
1. **Wrong URL**: Used `'offscreen.html'` instead of `'offscreen/offscreen.html'`
2. **Wrong Reason**: Used `'DISPLAY_MEDIA'` instead of `'BLOBS'`
3. **Missing Error Handling**: No try-catch block
4. **Missing API Check**: Didn't check if offscreen API exists

### After (Fixed)
```typescript
export async function ensureOffscreenDocument(): Promise<void> {
  try {
    // For Chrome/Chromium browsers that support offscreen API
    const offscreenAPI = (globalThis as any).chrome?.offscreen;
    
    if (!offscreenAPI) {
      console.warn('Offscreen API not available');
      return;
    }
    
    // Check if offscreen document already exists
    const hasDoc = await offscreenAPI.hasDocument?.();
    
    if (hasDoc) {
      return; // Already exists
    }
    
    // Create offscreen document
    await offscreenAPI.createDocument({
      url: 'offscreen/offscreen.html',        // ✅ Correct path
      reasons: ['BLOBS'],                     // ✅ Correct reason
      justification: 'Canvas operations for drawing highlights on screenshots'
    });
  } catch (error) {
    console.error('Error creating offscreen document:', error);
  }
}
```

**Fixes:**
1. ✅ **Correct URL**: `'offscreen/offscreen.html'` matches the actual file location
2. ✅ **Correct Reason**: `'BLOBS'` is appropriate for canvas operations
3. ✅ **Error Handling**: Wrapped in try-catch to prevent crashes
4. ✅ **API Check**: Verifies offscreen API exists before use

## How Click Tracking Works

### Flow
1. **User clicks** on page
2. **Content script** captures click event with coordinates
3. **Content script** sends `CLICK_TRACKED` message to background
4. **Background script** receives message
5. **Background script** calls `captureWithHighlight()`
6. **Screenshot utility** captures visible tab
7. **Screenshot utility** calls `ensureOffscreenDocument()`
8. **Offscreen document** is created/verified
9. **Background script** sends screenshot to offscreen document
10. **Offscreen document** draws highlight using canvas
11. **Offscreen document** returns highlighted screenshot
12. **Background script** saves entry to history

### Why Offscreen Document is Needed
- Canvas operations (drawing highlights) require DOM access
- Background scripts (service workers) don't have DOM access
- Offscreen documents provide isolated DOM environment
- They run in background without affecting visible pages

## Reason: BLOBS vs DISPLAY_MEDIA

### BLOBS
- **Purpose**: Handle binary data operations
- **Use Cases**: Canvas operations, image processing, file handling
- **Our Use**: Drawing highlights on screenshots using canvas

### DISPLAY_MEDIA (Wrong)
- **Purpose**: Screen recording and media capture
- **Use Cases**: Screen sharing, video recording
- **Not Suitable**: For our canvas drawing operations

## Testing
1. Start tracking in the extension popup
2. Click anywhere on a webpage
3. Check browser console for:
   - Content script: `"Click tracked: { x, y, element, ... }"`
   - Background: `"Recorded click with screenshot: { ... }"`
4. Open popup and verify click entry appears in history
5. Click on entry to view screenshot with red highlight

## Status
✅ **Fixed** - Click tracking now works correctly with proper offscreen document configuration.
