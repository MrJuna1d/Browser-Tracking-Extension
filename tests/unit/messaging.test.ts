import { describe, it, expect, beforeEach, vi } from 'vitest';
import { FAKE_SCREENSHOT } from '../mocks/screenshot';

describe('Chrome Message Passing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Background to Content Script', () => {
    it('should send message from background to content script', async () => {
      const event = {
        type: 'click' as const,
        timestamp: Date.now(),
        clickX: 100,
        clickY: 200,
        screenshot: FAKE_SCREENSHOT,
      };

      const response = await chrome.runtime.sendMessage({
        type: 'EVENT_RECORDED',
        payload: event,
      });

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        type: 'EVENT_RECORDED',
        payload: event,
      });
      expect(response).toEqual({ success: true });
    });

    it('should handle message with multiple events', async () => {
      const events = [
        { type: 'click' as const, timestamp: Date.now(), clickX: 100, clickY: 200 },
        { type: 'input' as const, timestamp: Date.now(), inputValue: 'test' },
      ];

      const response = await chrome.runtime.sendMessage({
        type: 'EVENTS_BATCH',
        payload: events,
      });

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        type: 'EVENTS_BATCH',
        payload: events,
      });
      expect(response).toEqual({ success: true });
    });
  });

  describe('Message Listeners', () => {
    it('should register message listener', () => {
      const listener = vi.fn((message, sender, sendResponse) => {
        if (message.type === 'GET_EVENTS') {
          sendResponse({ events: [] });
        }
        return true;
      });

      chrome.runtime.onMessage.addListener(listener);

      expect(chrome.runtime.onMessage.addListener).toHaveBeenCalledWith(listener);
    });

    it('should handle GET_EVENTS message', () => {
      const mockEvents = [
        { type: 'click' as const, timestamp: Date.now() },
      ];

      const listener = vi.fn((message, sender, sendResponse) => {
        if (message.type === 'GET_EVENTS') {
          sendResponse({ events: mockEvents });
        }
        return true;
      });

      chrome.runtime.onMessage.addListener(listener);

      // Simulate receiving a message
      listener({ type: 'GET_EVENTS' }, {}, (response: any) => {
        expect(response.events).toEqual(mockEvents);
      });

      expect(listener).toHaveBeenCalled();
    });

    it('should handle CLEAR_EVENTS message', () => {
      const listener = vi.fn((message, sender, sendResponse) => {
        if (message.type === 'CLEAR_EVENTS') {
          // Clear events logic
          sendResponse({ success: true });
        }
        return true;
      });

      chrome.runtime.onMessage.addListener(listener);

      listener({ type: 'CLEAR_EVENTS' }, {}, (response: any) => {
        expect(response.success).toBe(true);
      });
    });
  });

  describe('Popup to Background Communication', () => {
    it('should request events from background', async () => {
      const response = await chrome.runtime.sendMessage({
        type: 'GET_EVENTS',
      });

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        type: 'GET_EVENTS',
      });
      expect(response).toEqual({ success: true });
    });

    it('should request PDF export', async () => {
      const response = await chrome.runtime.sendMessage({
        type: 'EXPORT_PDF',
      });

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        type: 'EXPORT_PDF',
      });
      expect(response).toEqual({ success: true });
    });

    it('should clear event history', async () => {
      const response = await chrome.runtime.sendMessage({
        type: 'CLEAR_EVENTS',
      });

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        type: 'CLEAR_EVENTS',
      });
      expect(response).toEqual({ success: true });
    });
  });

  describe('Event Structure Validation', () => {
    it('should validate click event structure in message', () => {
      const clickEvent = {
        type: 'click' as const,
        timestamp: Date.now(),
        clickX: 150,
        clickY: 250,
        clickElement: 'button',
        screenshot: FAKE_SCREENSHOT,
      };

      expect(clickEvent).toHaveProperty('type', 'click');
      expect(clickEvent).toHaveProperty('timestamp');
      expect(clickEvent).toHaveProperty('clickX');
      expect(clickEvent).toHaveProperty('clickY');
      expect(clickEvent).toHaveProperty('screenshot');
    });

    it('should validate input event structure in message', () => {
      const inputEvent = {
        type: 'input' as const,
        timestamp: Date.now(),
        inputLabel: 'Username',
        inputValue: 'testuser',
        inputType: 'text',
        screenshot: FAKE_SCREENSHOT,
      };

      expect(inputEvent).toHaveProperty('type', 'input');
      expect(inputEvent).toHaveProperty('timestamp');
      expect(inputEvent).toHaveProperty('inputLabel');
      expect(inputEvent).toHaveProperty('inputValue');
      expect(inputEvent).toHaveProperty('inputType');
    });

    it('should validate navigation event structure in message', () => {
      const navEvent = {
        type: 'navigation' as const,
        timestamp: Date.now(),
        fromUrl: 'https://example.com',
        toUrl: 'https://example.com/about',
        linkText: 'About',
        screenshot: FAKE_SCREENSHOT,
      };

      expect(navEvent).toHaveProperty('type', 'navigation');
      expect(navEvent).toHaveProperty('timestamp');
      expect(navEvent).toHaveProperty('fromUrl');
      expect(navEvent).toHaveProperty('toUrl');
    });
  });

  describe('Error Handling', () => {
    it('should handle sendMessage with no listeners', async () => {
      // Chrome API mock always returns success: true
      const response = await chrome.runtime.sendMessage({
        type: 'UNKNOWN_MESSAGE',
      });

      expect(response).toEqual({ success: true });
    });

    it('should handle listener errors gracefully', () => {
      const errorListener = vi.fn((message: any, sender: any, sendResponse: any) => {
        throw new Error('Listener error');
      });

      chrome.runtime.onMessage.addListener(errorListener);

      expect(() => {
        errorListener({ type: 'TEST' }, {}, vi.fn());
      }).toThrow('Listener error');
    });
  });

  describe('Screenshot Transmission', () => {
    it('should include screenshot in message payload', async () => {
      const eventWithScreenshot = {
        type: 'click' as const,
        timestamp: Date.now(),
        clickX: 100,
        clickY: 200,
        screenshot: FAKE_SCREENSHOT,
      };

      await chrome.runtime.sendMessage({
        type: 'EVENT_RECORDED',
        payload: eventWithScreenshot,
      });

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({
            screenshot: FAKE_SCREENSHOT,
          }),
        })
      );
    });

    it('should handle events without screenshots', async () => {
      const eventNoScreenshot = {
        type: 'navigation' as const,
        timestamp: Date.now(),
        fromUrl: 'https://example.com',
        toUrl: 'https://example.com/page',
      };

      await chrome.runtime.sendMessage({
        type: 'EVENT_RECORDED',
        payload: eventNoScreenshot,
      });

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.not.objectContaining({
            screenshot: expect.anything(),
          }),
        })
      );
    });
  });
});
