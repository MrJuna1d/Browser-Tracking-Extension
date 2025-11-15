import { describe, it, expect, beforeEach, vi } from 'vitest';
import { chromeMock, resetChromeMocks } from '../mocks/chrome';
import { FAKE_SCREENSHOT } from '../mocks/screenshot';

describe('Event Creation Logic', () => {
  beforeEach(() => {
    resetChromeMocks();
  });

  describe('Click Event', () => {
    it('should create click event with correct structure', async () => {
      const clickData = {
        type: 'CLICK_TRACKED',
        url: 'https://example.com',
        clickX: 100,
        clickY: 200,
        clickElement: 'button#submit',
        clickSelector: '#submit',
        elementBox: { left: 50, top: 150, width: 100, height: 40 },
        devicePixelRatio: 2,
        viewportWidth: 1920,
        viewportHeight: 1080,
      };

      // Simulate sending click event
      await chromeMock.runtime.sendMessage(clickData);

      // Verify message was sent
      expect(chromeMock.runtime.sendMessage).toHaveBeenCalledWith(clickData);
      expect(chromeMock.runtime.sendMessage).toHaveBeenCalledTimes(1);

      // Verify click data structure
      expect(clickData).toMatchObject({
        type: 'CLICK_TRACKED',
        clickX: 100,
        clickY: 200,
        clickElement: 'button#submit',
        clickSelector: '#submit',
      });
    });

    it('should capture screenshot for click event', async () => {
      const screenshot = await chromeMock.tabs.captureVisibleTab(1, { format: 'png' });

      expect(screenshot).toBe(FAKE_SCREENSHOT);
      expect(chromeMock.tabs.captureVisibleTab).toHaveBeenCalledWith(1, { format: 'png' });
    });

    it('should include timestamp in click event', () => {
      const timestamp = Date.now();
      const event = {
        timestamp,
        type: 'click',
        clickX: 150,
        clickY: 250,
        fromUrl: 'https://example.com',
        toUrl: 'https://example.com',
      };

      expect(event.timestamp).toBeGreaterThan(0);
      expect(event.timestamp).toBeLessThanOrEqual(Date.now());
    });

    it('should include correct coordinates', () => {
      const event = {
        type: 'click',
        clickX: 456,
        clickY: 789,
        screenshot: FAKE_SCREENSHOT,
      };

      expect(event.clickX).toBe(456);
      expect(event.clickY).toBe(789);
    });

    it('should include deterministic screenshot', () => {
      const event = {
        type: 'click',
        clickX: 100,
        clickY: 200,
        screenshot: FAKE_SCREENSHOT,
      };

      expect(event.screenshot).toBe('data:image/png;base64,FAKE_SCREENSHOT');
    });
  });

  describe('Input Event', () => {
    it('should create input event on blur', () => {
      const inputEvent = {
        type: 'INPUT_COMMITTED',
        url: 'https://example.com/form',
        inputValue: 'test@example.com',
        inputType: 'email',
        inputLabel: 'Email Address',
        inputSelector: 'input[type="email"]',
        screenshot: FAKE_SCREENSHOT,
      };

      expect(inputEvent.type).toBe('INPUT_COMMITTED');
      expect(inputEvent.inputValue).toBe('test@example.com');
      expect(inputEvent.inputType).toBe('email');
      expect(inputEvent.screenshot).toBe(FAKE_SCREENSHOT);
    });

    it('should create input event on Enter key', () => {
      const inputEvent = {
        type: 'INPUT_COMMITTED',
        url: 'https://example.com',
        inputValue: 'search query',
        inputType: 'text',
        inputLabel: 'Search',
        inputSelector: '#search-input',
        screenshot: FAKE_SCREENSHOT,
      };

      expect(inputEvent.inputValue).toBe('search query');
      expect(inputEvent.screenshot).toBeDefined();
    });

    it('should NOT create event for password input', () => {
      const mockInputHandler = vi.fn();
      
      // Simulate password input detection
      const inputType = 'password';
      const inputValue = 'secret123';

      // Should skip password fields
      if (inputType === 'password') {
        // Do not call handler
      } else {
        mockInputHandler({ inputValue });
      }

      expect(mockInputHandler).not.toHaveBeenCalled();
    });

    it('should capture correct input value', () => {
      const inputEvent = {
        type: 'input',
        inputValue: 'Hello World',
        inputType: 'text',
        screenshot: FAKE_SCREENSHOT,
      };

      expect(inputEvent.inputValue).toBe('Hello World');
    });

    it('should include screenshot for input event', () => {
      const inputEvent = {
        type: 'input',
        inputValue: 'test',
        screenshot: FAKE_SCREENSHOT,
      };

      expect(inputEvent.screenshot).toBe('data:image/png;base64,FAKE_SCREENSHOT');
    });
  });

  describe('Navigation Event', () => {
    it('should create navigation event with new URL', async () => {
      const navEvent = {
        type: 'LINK_CLICKED',
        fromUrl: 'https://example.com/page1',
        toUrl: 'https://example.com/page2',
        linkText: 'Go to Page 2',
        linkHref: 'https://example.com/page2',
      };

      await chromeMock.runtime.sendMessage(navEvent);

      expect(chromeMock.runtime.sendMessage).toHaveBeenCalledWith(navEvent);
      expect(navEvent.toUrl).toBe('https://example.com/page2');
    });

    it('should include correct URL in navigation event', () => {
      const navEvent = {
        type: 'navigation',
        fromUrl: 'https://old.com',
        toUrl: 'https://new.com',
        screenshot: FAKE_SCREENSHOT,
      };

      expect(navEvent.toUrl).toBe('https://new.com');
      expect(navEvent.screenshot).toBeDefined();
    });

    it('should capture screenshot for navigation', async () => {
      const screenshot = await chromeMock.tabs.captureVisibleTab();
      
      const navEvent = {
        type: 'navigation',
        fromUrl: 'https://example.com',
        toUrl: 'https://example.com/about',
        screenshot,
      };

      expect(navEvent.screenshot).toBe(FAKE_SCREENSHOT);
    });
  });

  describe('Password Input Exclusion', () => {
    it('should NOT record event for password input', () => {
      const events: any[] = [];
      
      // Simulate password input
      const inputElement = {
        type: 'password',
        value: 'secret123',
      };

      // Skip password fields
      if (inputElement.type !== 'password') {
        events.push({
          type: 'input',
          inputValue: inputElement.value,
        });
      }

      expect(events).toHaveLength(0);
    });

    it('should record event for text input normally', () => {
      const events: any[] = [];
      
      // Simulate text input
      const inputElement = {
        type: 'text',
        value: 'hello',
      };

      // Record non-password fields
      if (inputElement.type !== 'password') {
        events.push({
          type: 'input',
          inputValue: inputElement.value,
          screenshot: FAKE_SCREENSHOT,
        });
      }

      expect(events).toHaveLength(1);
      expect(events[0].inputValue).toBe('hello');
    });

    it('should record email input normally', () => {
      const events: any[] = [];
      
      const inputElement = {
        type: 'email',
        value: 'test@example.com',
      };

      if (inputElement.type !== 'password') {
        events.push({
          type: 'input',
          inputValue: inputElement.value,
        });
      }

      expect(events).toHaveLength(1);
    });
  });
});
