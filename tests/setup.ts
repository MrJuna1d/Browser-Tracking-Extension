import { expect, afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { chromeMock } from './mocks/chrome';

// Cleanup after each test
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

// Setup global Chrome API mock
(global as any).chrome = chromeMock;
(global as any).browser = chromeMock;

// Mock window.URL for tests
global.URL = class URL {
  hostname: string;
  pathname: string;
  href: string;

  constructor(url: string) {
    this.href = url;
    try {
      const urlObj = new (require('url').URL)(url);
      this.hostname = urlObj.hostname;
      this.pathname = urlObj.pathname;
    } catch {
      this.hostname = '';
      this.pathname = '';
    }
  }
} as any;
