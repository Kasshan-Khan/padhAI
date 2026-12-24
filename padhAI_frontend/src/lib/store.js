import { useCallback, useSyncExternalStore } from 'react';
import { getUserId } from './session';

// Study data is kept in this browser, under the signed-in user's id, so two people
// sharing a computer do not see each other's tasks and notes.
const cache = new Map();
const listeners = new Set();
const LEGACY_KEYS = { tasks: 'tasks' };

const keyFor = (name) => `padhai:${getUserId()}:${name}`;

const parse = (raw, fallback) => {
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) ?? fallback;
  } catch {
    return fallback;
  }
};

const read = (name, fallback) => {
  const key = keyFor(name);
  let raw = localStorage.getItem(key);

  // Tasks saved by earlier versions had no owner. Hand them to the first user who signs in.
  if (raw === null && LEGACY_KEYS[name] && getUserId() !== 'guest') {
    const legacy = localStorage.getItem(LEGACY_KEYS[name]);
    if (legacy !== null) {
      localStorage.setItem(key, legacy);
      localStorage.removeItem(LEGACY_KEYS[name]);
      raw = legacy;
    }
  }

  if (raw === null) return fallback;
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value;
  const value = parse(raw, fallback);
  cache.set(key, { raw, value });
  return value;
};

export const getStore = read;

export const setStore = (name, next, fallback) => {
  const key = keyFor(name);
  const value = typeof next === 'function' ? next(read(name, fallback)) : next;
  const raw = JSON.stringify(value);
  try {
    localStorage.setItem(key, raw);
  } catch {
    window.dispatchEvent(new CustomEvent('padhai:storage-full'));
    return;
  }
  cache.set(key, { raw, value });
  listeners.forEach((fn) => fn());
};

export const onStoreChange = (fn) => {
  listeners.add(fn);
  window.addEventListener('storage', fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', fn);
  };
};

// `fallback` must be a constant defined outside the component
export const useStore = (name, fallback) => {
  const value = useSyncExternalStore(onStoreChange, () => read(name, fallback));
  const set = useCallback((next) => setStore(name, next, fallback), [name, fallback]);
  return [value, set];
};

export const STORE_NAMES = ['tasks', 'notes', 'decks', 'attempts', 'seen', 'mistakes', 'sessions', 'chapters', 'matrix', 'plan', 'settings', 'chat'];

export const exportStore = () => {
  const data = {};
  STORE_NAMES.forEach((name) => {
    const raw = localStorage.getItem(keyFor(name));
    if (raw !== null) data[name] = parse(raw, null);
  });
  return { app: 'padhAI', version: 1, exportedAt: new Date().toISOString(), data };
};

export const importStore = (file) => {
  if (file?.app !== 'padhAI' || typeof file.data !== 'object' || !file.data) {
    throw new Error('That file is not a padhAI backup.');
  }
  const names = STORE_NAMES.filter((name) => {
    const value = file.data[name];
    if (value === undefined || value === null) return false;
    return ['settings', 'matrix', 'plan', 'chapters', 'seen'].includes(name) ? typeof value === 'object' : Array.isArray(value);
  });
  names.forEach((name) => setStore(name, file.data[name]));
  // Without its memory of the last sync, the next sync joins the backup with the copy in
  // the account. Otherwise anything missing from an old backup would be deleted there.
  if (read('sync', null)) setStore('sync', (old) => ({ ...old, base: {} }));
  return names;
};

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
