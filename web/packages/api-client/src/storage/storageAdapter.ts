export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class MemoryStorageAdapter implements StorageAdapter {
  private readonly store = new Map<string, string>();

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }
}

export class BrowserStorageAdapter implements StorageAdapter {
  private readonly fallback = new MemoryStorageAdapter();

  getItem(key: string): string | null {
    try {
      if (typeof globalThis.localStorage !== 'undefined') {
        return globalThis.localStorage.getItem(key);
      }
    } catch {
      // Fallback to memory when localStorage is restricted
    }
    return this.fallback.getItem(key);
  }

  setItem(key: string, value: string): void {
    try {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.setItem(key, value);
        return;
      }
    } catch {
      // Fallback to memory when localStorage is restricted
    }
    this.fallback.setItem(key, value);
  }

  removeItem(key: string): void {
    try {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.removeItem(key);
        return;
      }
    } catch {
      // Fallback to memory when localStorage is restricted
    }
    this.fallback.removeItem(key);
  }
}
