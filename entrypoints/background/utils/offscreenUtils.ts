/**
 * Ensure offscreen document exists for screenshot capture
 * Creates a new offscreen document if one doesn't exist
 */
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
      url: 'offscreen/offscreen.html',
      reasons: ['BLOBS'], // Use BLOBS reason for canvas operations
      justification: 'Canvas operations for drawing highlights on screenshots'
    });
  } catch (error) {
    console.error('Error creating offscreen document:', error);
  }
}
