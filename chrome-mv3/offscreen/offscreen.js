// Listen for messages from background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'DRAW_HIGHLIGHT') {
    drawHighlightOnScreenshot(
      message.dataUrl,
      message.clickX,
      message.clickY,
      message.elementBox,
      message.devicePixelRatio,
      message.viewportWidth,
      message.viewportHeight
    )
      .then(result => sendResponse({ success: true, screenshot: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    
    return true; // Keep message channel open for async response
  }
});

async function drawHighlightOnScreenshot(dataUrl, clickX, clickY, elementBox, devicePixelRatio = 1, viewportWidth, viewportHeight) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    
    img.onload = () => {
      // Create canvas with same dimensions as screenshot
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('Failed to get canvas context'));
        return;
      }
      
      // Calculate scale factor using device pixel ratio
      // Screenshots are captured at actual device resolution (viewport * DPR)
      const scale = devicePixelRatio || (img.width / viewportWidth) || 1;
      
      console.log('Canvas drawing:', {
        imgSize: { width: img.width, height: img.height },
        viewport: { width: viewportWidth, height: viewportHeight },
        devicePixelRatio: devicePixelRatio,
        scale: scale,
        clickX: clickX,
        clickY: clickY,
        scaledClickX: clickX * scale,
        scaledClickY: clickY * scale,
        elementBox: elementBox
      });
      
      // Draw original screenshot
      ctx.drawImage(img, 0, 0);
      
      // Scale coordinates to match screenshot resolution
      const scaledClickX = clickX * scale;
      const scaledClickY = clickY * scale;
      const scaledBox = {
        left: elementBox.left * scale,
        top: elementBox.top * scale,
        width: elementBox.width * scale,
        height: elementBox.height * scale
      };
      
      // Draw red box around element
      ctx.strokeStyle = '#FF0000';
      ctx.lineWidth = 3 * scale;
      ctx.shadowColor = 'rgba(255, 0, 0, 0.5)';
      ctx.shadowBlur = 10 * scale;
      ctx.strokeRect(scaledBox.left, scaledBox.top, scaledBox.width, scaledBox.height);
      
      // Draw semi-transparent red overlay on element
      ctx.fillStyle = 'rgba(255, 0, 0, 0.1)';
      ctx.fillRect(scaledBox.left, scaledBox.top, scaledBox.width, scaledBox.height);
      
      // Draw click marker (red dot)
      ctx.shadowBlur = 0;
      
      // White border for dot
      ctx.beginPath();
      ctx.arc(scaledClickX, scaledClickY, 10 * scale, 0, 2 * Math.PI);
      ctx.fillStyle = 'white';
      ctx.fill();
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 3 * scale;
      ctx.stroke();
      
      // Red center
      ctx.beginPath();
      ctx.arc(scaledClickX, scaledClickY, 7 * scale, 0, 2 * Math.PI);
      ctx.fillStyle = '#FF0000';
      ctx.fill();
      
      // Convert canvas to compressed JPEG data URL to reduce payload size
      // Use quality 0.75 for a good balance between size and visual fidelity.
      try {
        const result = canvas.toDataURL('image/jpeg', 0.75);
        resolve(result);
      } catch (error) {
        reject(error);
      }
    };
    
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = dataUrl;
  });
}

console.log('Offscreen document loaded for canvas operations');
