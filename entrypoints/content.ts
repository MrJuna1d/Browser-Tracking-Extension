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
      } else if (message.type === 'REMOVE_HIGHLIGHT') {
        removeClickHighlight(message.highlightId);
      }
    });

    // Helper function to get element description
    const getElementDescription = (element: HTMLElement): string => {
      let description = element.tagName.toLowerCase();
      
      if (element.id) description += `#${element.id}`;
      if (element.className) {
        const classes = element.className.split(' ').filter(c => c).slice(0, 2).join('.');
        if (classes) description += `.${classes}`;
      }
      
      const text = element.textContent?.trim().substring(0, 30);
      if (text) description += ` "${text}${text.length > 30 ? '...' : ''}"`;
      
      return description;
    };

    // Helper function to create and show click highlight
    const showClickHighlight = (x: number, y: number, element: HTMLElement): string => {
      const highlightId = 'wxt-click-highlight-' + Date.now();
      
      // Create highlight overlay
      const highlight = document.createElement('div');
      highlight.id = highlightId;
      highlight.style.cssText = `
        position: absolute;
        pointer-events: none;
        z-index: 999999;
        border: 3px solid #FF0000;
        background-color: rgba(255, 0, 0, 0.1);
        box-shadow: 0 0 10px rgba(255, 0, 0, 0.5);
        transition: all 0.3s ease;
      `;
      
      // Position highlight on the clicked element
      const rect = element.getBoundingClientRect();
      highlight.style.left = (rect.left + window.scrollX) + 'px';
      highlight.style.top = (rect.top + window.scrollY) + 'px';
      highlight.style.width = rect.width + 'px';
      highlight.style.height = rect.height + 'px';
      
      // Add click marker
      const marker = document.createElement('div');
      marker.style.cssText = `
        position: absolute;
        left: ${x - rect.left}px;
        top: ${y - rect.top}px;
        width: 20px;
        height: 20px;
        margin-left: -10px;
        margin-top: -10px;
        background-color: #FF0000;
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 0 10px rgba(0, 0, 0, 0.5);
      `;
      highlight.appendChild(marker);
      
      document.body.appendChild(highlight);
      
      return highlightId;
    };

    // Helper function to remove click highlight
    const removeClickHighlight = (highlightId: string) => {
      const highlight = document.getElementById(highlightId);
      if (highlight) {
        highlight.remove();
      }
    };

    // Track ALL clicks (including links)
    document.addEventListener('click', (event) => {
      if (!isTracking) return;

      const target = event.target as HTMLElement;
      const x = event.clientX;
      const y = event.clientY;
      
      // Check if it's a link click (for navigation)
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
      
      // Track the click itself (for all clicks, including links)
      const clickedElement = target;
      const elementDescription = getElementDescription(clickedElement);
      const elementSelector = getSelector(clickedElement);
      
      console.log('Click tracked:', { x, y, element: elementDescription });
      
      // Show highlight
      const highlightId = showClickHighlight(x, y, clickedElement);
      
      // Send click data to background
      browser.runtime.sendMessage({
        type: 'CLICK_TRACKED',
        url: window.location.href,
        clickX: x,
        clickY: y,
        clickElement: elementDescription,
        clickSelector: elementSelector,
        highlightId: highlightId
      }).catch((error) => {
        console.error('Failed to send click:', error);
        removeClickHighlight(highlightId);
      });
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

    // Track input fields and textareas
    const trackedInputs = new WeakMap<HTMLElement, string>();

    // Helper function to get input label/context
    const getInputLabel = (element: HTMLInputElement | HTMLTextAreaElement): string => {
      // Try to find associated label
      if (element.id) {
        const label = document.querySelector(`label[for="${element.id}"]`);
        if (label?.textContent) return label.textContent.trim();
      }
      
      // Check for parent label
      const parentLabel = element.closest('label');
      if (parentLabel?.textContent) {
        return parentLabel.textContent.replace(element.value, '').trim();
      }
      
      // Use placeholder, name, or aria-label
      return element.placeholder || element.name || element.getAttribute('aria-label') || 'Unknown field';
    };

    // Helper function to get CSS selector for element
    const getSelector = (element: HTMLElement): string => {
      if (element.id) return `#${element.id}`;
      if ('name' in element && element.name) return `[name="${element.name}"]`;
      if (element.className) {
        const classes = element.className.split(' ').filter(c => c).join('.');
        if (classes) return `${element.tagName.toLowerCase()}.${classes}`;
      }
      return element.tagName.toLowerCase();
    };

    // Helper function to send input commit
    const commitInput = (element: HTMLInputElement | HTMLTextAreaElement) => {
      if (!isTracking) return;
      
      const value = element.value.trim();
      if (!value) return; // Don't track empty inputs
      
      const previousValue = trackedInputs.get(element);
      if (value === previousValue) return; // Don't track if value hasn't changed
      
      trackedInputs.set(element, value);
      
      const inputData = {
        type: 'INPUT_COMMITTED',
        url: window.location.href,
        inputValue: value,
        inputType: element.type || 'textarea',
        inputLabel: getInputLabel(element),
        inputSelector: getSelector(element)
      };
      
      console.log('Input committed:', inputData);
      
      browser.runtime.sendMessage(inputData).catch((error) => {
        console.error('Failed to send input commit:', error);
      });
    };

    // Listen for focus on input fields
    document.addEventListener('focusin', (event) => {
      if (!isTracking) return;
      
      const target = event.target as HTMLElement;
      
      // Check if it's an input or textarea
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        const element = target as HTMLInputElement | HTMLTextAreaElement;
        
        // Skip password fields
        if (element.type === 'password') return;
        
        // Store the initial value
        trackedInputs.set(element, element.value);
      }
    }, true);

    // Listen for Enter key
    document.addEventListener('keydown', (event) => {
      if (!isTracking) return;
      if (event.key !== 'Enter') return;
      
      const target = event.target as HTMLElement;
      
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        const element = target as HTMLInputElement | HTMLTextAreaElement;
        
        // Skip password fields
        if (element.type === 'password') return;
        
        // For textarea, only commit on Ctrl+Enter or Cmd+Enter
        if (target.tagName === 'TEXTAREA' && !event.ctrlKey && !event.metaKey) return;
        
        commitInput(element);
      }
    }, true);

    // Listen for blur (click away)
    document.addEventListener('blur', (event) => {
      if (!isTracking) return;
      
      const target = event.target as HTMLElement;
      
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        const element = target as HTMLInputElement | HTMLTextAreaElement;
        
        // Skip password fields
        if (element.type === 'password') return;
        
        commitInput(element);
      }
    }, true);
  },
});
