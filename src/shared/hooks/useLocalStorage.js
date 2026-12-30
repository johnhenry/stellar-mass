import { useCallback, useSyncExternalStore } from 'react';

/**
 * useState that persists to localStorage.
 *
 * The setter is stable, every component using a key sees the same value, and
 * changes from other tabs are picked up. `initialValue` must be a constant.
 */
const listeners = new Set();
const cache = new Map();

function subscribe(listener) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

function read(key, initialValue) {
  let raw = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    // Storage can be blocked; fall back to what this page last wrote.
    return cache.get(key)?.value ?? initialValue;
  }
  if (raw === null) return initialValue;
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value;
  let value = initialValue;
  try {
    value = JSON.parse(raw) ?? initialValue;
  } catch {
    // A damaged entry counts as no entry.
  }
  cache.set(key, { raw, value });
  return value;
}

export function useLocalStorage(key, initialValue) {
  const value = useSyncExternalStore(subscribe, () => read(key, initialValue));

  const setValue = useCallback(
    (next) => {
      const previous = read(key, initialValue);
      const stored = next instanceof Function ? next(previous) : next;
      if (stored === previous) return;
      const raw = JSON.stringify(stored);
      cache.set(key, { raw, value: stored });
      try {
        localStorage.setItem(key, raw);
      } catch (error) {
        console.warn(`Could not save ${key}:`, error);
      }
      listeners.forEach((listener) => listener());
    },
    [key, initialValue],
  );

  return [value, setValue];
}
