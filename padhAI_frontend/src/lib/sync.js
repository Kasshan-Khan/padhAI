import { useSyncExternalStore } from 'react';
import { api } from './api';
import { hash, merge, pieceHashes, sameData } from './merge';
import { getToken, getUserId } from './session';
import { getStore, onStoreChange, setStore } from './store';

// Optional: keeps a copy of the study data in the student's account, so a phone and a
// laptop show the same tasks and notes. It is off until they turn it on in Settings.
// The chat and the running timer stay on the device.
const NAMES = ['tasks', 'notes', 'decks', 'attempts', 'seen', 'mistakes', 'sessions', 'chapters', 'matrix', 'plan', 'settings'];
const OFF = { on: false, base: {} };
const WAIT_AFTER_CHANGE = 5_000;
const WAIT_BETWEEN_CHECKS = 60_000;

let status = { state: 'idle', at: 0, message: '' };
const watchers = new Set();
const report = (next) => {
  status = { ...status, ...next };
  watchers.forEach((fn) => fn());
};
const watch = (fn) => {
  watchers.add(fn);
  return () => watchers.delete(fn);
};
export const useSyncStatus = () => useSyncExternalStore(watch, () => status);

const state = () => getStore('sync', OFF);
const fingerprint = (name) => {
  const value = getStore(name, null);
  return value === null ? '' : hash(JSON.stringify(value));
};
const changedHere = (name) => fingerprint(name) !== (state().base[name]?.hash || '');

const remember = (name, version) => {
  const value = getStore(name, null);
  setStore('sync', (old) => ({ ...old, base: { ...old.base, [name]: { version, hash: fingerprint(name), items: pieceHashes(name, value) } } }), OFF);
};

const SIGNED_OUT = new Error('signed out');

const syncOne = async (name, there, userId) => {
  const check = () => {
    // Someone else may have signed in while a request was on its way
    if (getUserId() !== userId || !state().on) throw SIGNED_OUT;
  };
  let version = there;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const base = state().base[name];
    if (version !== (base?.version || 0)) {
      const remote = await api(`/sync/${name}`);
      check();
      version = remote.version;
      const theirs = remote.json === null ? null : JSON.parse(remote.json);
      const merged = merge(name, base?.items, getStore(name, null), theirs);
      if (merged !== null && !sameData(name, merged, getStore(name, null))) {
        setStore(name, merged);
        if (!sameData(name, merged, getStore(name, null))) throw new Error('This browser is out of storage.');
      }
      if (sameData(name, merged, theirs)) return remember(name, version);
    } else if (!changedHere(name)) return undefined;

    const value = getStore(name, null);
    if (value === null) return undefined;
    const sent = { hash: fingerprint(name), items: pieceHashes(name, value) };
    try {
      const saved = await api(`/sync/${name}`, { json: JSON.stringify(value), version }, { method: 'PUT' });
      check();
      // Remember what was sent, not what is here now: it may have changed meanwhile
      setStore('sync', (old) => ({ ...old, base: { ...old.base, [name]: { version: saved.version, ...sent } } }), OFF);
      return undefined;
    } catch (error) {
      if (error.status !== 409) throw error;
      check();
      version = -1; // another device was faster: read its copy and merge
    }
  }
  throw new Error('Your devices are changing the same data. Sync will try again soon.');
};

let running = false;
let again = false;
let lastCheck = 0;

export const syncNow = async () => {
  if (!state().on || !getToken()) return;
  if (running) {
    again = true;
    return;
  }
  running = true;
  again = false;
  lastCheck = Date.now();
  const userId = getUserId();
  report({ state: 'busy' });
  try {
    const { versions } = await api('/sync');
    for (const name of NAMES) {
      if (getUserId() !== userId || !state().on) throw SIGNED_OUT;
      if ((versions[name] || 0) !== (state().base[name]?.version || 0) || changedHere(name)) await syncOne(name, versions[name] || 0, userId);
    }
    report({ state: 'done', at: Date.now(), message: '' });
  } catch (error) {
    if (error === SIGNED_OUT) report({ state: 'idle', message: '' });
    else report({ state: 'error', message: error.message });
  } finally {
    running = false;
    if (again) syncNow();
  }
};

export const useSyncOn = () => useSyncExternalStore(onStoreChange, () => state().on);

export const turnOnSync = () => {
  setStore('sync', { on: true, base: {} });
  return syncNow();
};
export const turnOffSync = () => {
  setStore('sync', { on: false, base: {} });
  report({ state: 'idle', at: 0, message: '' });
};
export const deleteAccountCopy = async () => {
  turnOffSync();
  await api('/sync', undefined, { method: 'DELETE' });
};

// On a new device: is there a copy in the account that could be brought here?
export const accountHasCopy = async () => {
  if (getStore('sync', null)) return false; // already answered on this device
  const { versions } = await api('/sync');
  return Object.keys(versions).length > 0;
};

// Runs while someone is signed in. Returns a function that stops it.
export const startSync = () => {
  let timer;
  const afterChange = onStoreChange(() => {
    if (running || !state().on) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (NAMES.some(changedHere)) syncNow();
    }, WAIT_AFTER_CHANGE);
  });
  const onShow = () => {
    if (document.visibilityState === 'hidden') {
      if (state().on && NAMES.some(changedHere)) syncNow(); // do not wait: the tab may be closing
    } else if (Date.now() - lastCheck > WAIT_BETWEEN_CHECKS) syncNow();
  };
  document.addEventListener('visibilitychange', onShow);
  window.addEventListener('online', syncNow);
  syncNow();
  return () => {
    clearTimeout(timer);
    afterChange();
    document.removeEventListener('visibilitychange', onShow);
    window.removeEventListener('online', syncNow);
  };
};
