import { vi } from 'vitest';

/**
 * Mock storage implementation
 */
class MockStorage {
  private store: Map<string, any> = new Map();

  async getItem<T>(key: string): Promise<T | null> {
    return this.store.get(key) ?? null;
  }

  async setItem(key: string, value: any): Promise<void> {
    this.store.set(key, value);
  }

  async removeItem(key: string): Promise<void> {
    this.store.delete(key);
  }

  async clear(): Promise<void> {
    this.store.clear();
  }

  // Test helpers
  getAllKeys(): string[] {
    return Array.from(this.store.keys());
  }

  getAll(): Record<string, any> {
    const obj: Record<string, any> = {};
    this.store.forEach((value, key) => {
      obj[key] = value;
    });
    return obj;
  }
}

export const mockStorage = new MockStorage();

export const resetStorage = () => {
  mockStorage.clear();
};
