import { browser } from 'wxt/browser';

export default defineContentScript({
  matches: ['<all_urls>'],
  main() {
    console.log('Link Tracker Content Script Loaded on:', window.location.href);

    let isTracking = false;
    let lastUrl = window.location.href;

    // Get initial tracking state
    browser.runtime.sendMessage({ type: 'GET_TRACKING_STATE' }).then((response) => {
      isTracking = response.isTracking;
      console.log('Initial tracking state:', isTracking);
    });

    // Listen for tracking state changes
    browser.runtime.onMessage.addListener((message) => {
      if (message.type === 'TRACKING_STARTED') {
        isTracking = true;
        console.log('Tracking started');
      } else if (message.type === 'TRACKING_STOPPED') {
        isTracking = false;
        console.log('Tracking stopped');
      }
    });

    // Track link clicks
    document.addEventListener('click', (event) => {
      if (!isTracking) return;

      const target = event.target as HTMLElement;
      const link = target.closest('a');

      if (link && link.href) {
        const linkText = link.textContent?.trim() || link.getAttribute('aria-label') || '';
        const fromUrl = window.location.href;
        const toUrl = link.href;

        console.log('Link clicked:', { linkText, fromUrl, toUrl });

        // Get current tab ID and send to background script
        browser.runtime.sendMessage({
          type: 'LINK_CLICKED',
          fromUrl,
          toUrl,
          linkText,
          linkHref: link.href,
          tabId: true // Signal that we need tab info
        }).catch((error) => {
          console.error('Failed to send link click:', error);
        });
      }
    }, true); // Use capture phase to catch all clicks

    // Track navigation changes (for SPAs and history navigation)
    const observer = new MutationObserver(() => {
      if (!isTracking) return;

      const currentUrl = window.location.href;
      if (currentUrl !== lastUrl) {
        console.log('URL changed:', { from: lastUrl, to: currentUrl });

        browser.runtime.sendMessage({
          type: 'LINK_CLICKED',
          fromUrl: lastUrl,
          toUrl: currentUrl,
          linkText: 'Navigation',
          linkHref: currentUrl
        }).catch((error) => {
          console.error('Failed to send navigation:', error);
        });

        lastUrl = currentUrl;
      }
    });

    observer.observe(document, { subtree: true, childList: true });

    // Also use popstate for back/forward navigation
    window.addEventListener('popstate', () => {
      if (!isTracking) return;

      const currentUrl = window.location.href;
      if (currentUrl !== lastUrl) {
        console.log('Popstate navigation:', { from: lastUrl, to: currentUrl });

        browser.runtime.sendMessage({
          type: 'LINK_CLICKED',
          fromUrl: lastUrl,
          toUrl: currentUrl,
          linkText: 'Back/Forward Navigation',
          linkHref: currentUrl
        }).catch((error) => {
          console.error('Failed to send popstate navigation:', error);
        });

        lastUrl = currentUrl;
      }
    });
  },
});
