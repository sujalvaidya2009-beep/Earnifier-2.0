import '@testing-library/jest-dom/vitest'

// Node 26 disables native localStorage without --localstorage-file; provide an in-memory mock for tests.
if (typeof window !== 'undefined' && typeof window.localStorage?.getItem !== 'function') {
  const store = new Map<string, string>()
  const mockStorage: Storage = {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key)
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value))
    },
  }
  Object.defineProperty(window, 'localStorage', { value: mockStorage, configurable: true })
  Object.defineProperty(globalThis, 'localStorage', { value: mockStorage, configurable: true })
}

// jsdom does not implement window.scrollTo; stub it cleanly for route-transition scroll-to-top.
if (typeof window !== 'undefined') {
  window.scrollTo = () => {}
}
