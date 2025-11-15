import { vi } from 'vitest';

// Mock Chrome runtime API
const runtimeMock = {
  sendMessage: vi.fn().mockResolvedValue({ success: true }),
  onMessage: {
    addListener: vi.fn(),
    removeListener: vi.fn(),
  },
  getURL: vi.fn((path) => `chrome-extension://fake-id/${path}`),
};

// Mock Chrome storage API
const storageMock = {
  local: {
    get: vi.fn().mockResolvedValue({}),
    set: vi.fn().mockResolvedValue(undefined),
    remove: vi.fn().mockResolvedValue(undefined),
    clear: vi.fn().mockResolvedValue(undefined),
  },
  sync: {
    get: vi.fn().mockResolvedValue({}),
    set: vi.fn().mockResolvedValue(undefined),
  },
};

// Mock Chrome tabs API with deterministic screenshot
const tabsMock = {
  query: vi.fn().mockResolvedValue([]),
  create: vi.fn().mockResolvedValue({ id: 1 }),
  update: vi.fn().mockResolvedValue({ id: 1 }),
  remove: vi.fn().mockResolvedValue(undefined),
  sendMessage: vi.fn().mockResolvedValue({ success: true }),
  captureVisibleTab: vi.fn().mockResolvedValue('data:image/png;base64,FAKE_SCREENSHOT'),
  onCreated: {
    addListener: vi.fn(),
  },
  onUpdated: {
    addListener: vi.fn(),
  },
  onRemoved: {
    addListener: vi.fn(),
  },
  onActivated: {
    addListener: vi.fn(),
  },
};

// Mock Chrome offscreen API
const offscreenMock = {
  createDocument: vi.fn().mockResolvedValue(undefined),
  hasDocument: vi.fn().mockResolvedValue(false),
};

// Combined Chrome API mock
export const chromeMock = {
  runtime: runtimeMock,
  storage: storageMock,
  tabs: tabsMock,
  offscreen: offscreenMock,
};

// Reset all mocks
export const resetChromeMocks = () => {
  Object.values(chromeMock).forEach((api) => {
    Object.values(api).forEach((method) => {
      if (typeof method === 'function' && 'mockClear' in method) {
        (method as any).mockClear();
      }
    });
  });
};
