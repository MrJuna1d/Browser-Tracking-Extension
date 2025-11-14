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
      
      // Get element bounding box for post-processing highlight
      const rect = clickedElement.getBoundingClientRect();
      const elementBox = {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height
      };
      
      console.log('Click tracked:', { 
        x, 
        y, 
        element: elementDescription,
        devicePixelRatio: window.devicePixelRatio,
        viewport: { width: window.innerWidth, height: window.innerHeight }
      });
      
      // Send click data to background (NO visible highlight)
      browser.runtime.sendMessage({
        type: 'CLICK_TRACKED',
        url: window.location.href,
        clickX: x,
        clickY: y,
        clickElement: elementDescription,
        clickSelector: elementSelector,
        elementBox: elementBox, // Send element dimensions for canvas drawing
        devicePixelRatio: window.devicePixelRatio,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight
      }).catch((error) => {
        console.error('Failed to send click:', error);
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
      if (!isTracking) {
        console.log('Input not committed - tracking is off');
        return;
      }
      
      const value = element.value.trim();
      if (!value) {
        console.log('Input not committed - value is empty');
        return; // Don't track empty inputs
      }
      
      const previousValue = trackedInputs.get(element) || '';
      if (value === previousValue) {
        console.log('Input not committed - value unchanged:', value);
        return; // Don't track if value hasn't changed
      }
      
      trackedInputs.set(element, value);
      
      const inputData = {
        type: 'INPUT_COMMITTED',
        url: window.location.href,
        inputValue: value,
        inputType: element.type || 'textarea',
        inputLabel: getInputLabel(element),
        inputSelector: getSelector(element)
      };
      
      console.log('✅ Input committed and sent to background:', inputData);
      
      browser.runtime.sendMessage(inputData).catch((error) => {
        console.error('❌ Failed to send input commit:', error);
      });
    };

    // Listen for focus on input fields
    document.addEventListener('focusin', (event) => {
      if (!isTracking) return;
      
      const target = event.target as HTMLElement;
      
      console.log('Focusin event on:', target.tagName, target);
      
      // Check if it's an input or textarea
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        const element = target as HTMLInputElement | HTMLTextAreaElement;
        
        // Skip password fields
        if (element.type === 'password') {
          console.log('Skipping password field focus');
          return;
        }
        
        // Store the initial value
        trackedInputs.set(element, element.value);
        console.log('Tracking input field:', getInputLabel(element), 'Initial value:', element.value);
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

    // Listen for blur (click away) - use focusout for better event bubbling
    document.addEventListener('focusout', (event) => {
      if (!isTracking) return;
      
      const target = event.target as HTMLElement;
      
      console.log('Focusout event on:', target.tagName, target);
      
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        const element = target as HTMLInputElement | HTMLTextAreaElement;
        
        // Skip password fields
        if (element.type === 'password') {
          console.log('Skipping password field');
          return;
        }
        
        console.log('Committing input on blur:', element.value);
        commitInput(element);
      }
    }, true);
  },
});
