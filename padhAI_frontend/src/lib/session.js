import { useSyncExternalStore } from 'react';

// Login state lives in localStorage. Everything reads and writes it through here,
// so a login, logout or expired session updates every screen at once.
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user')) || null;
  } catch {
    return null;
  }
};

const decode = (token) => {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(part));
  } catch {
    return null;
  }
};

export const getToken = () => {
  const token = localStorage.getItem('token');
  if (!token) return null;
  const exp = decode(token)?.exp;
  return exp && exp * 1000 < Date.now() ? null : token;
};

export const getUserId = () => decode(localStorage.getItem('token') || '')?._id || 'guest';

// True after someone chose Log out, so the next login starts fresh on Today
let loggedOutOnPurpose = false;
export const wasLogout = () => loggedOutOnPurpose;

export const setSession = ({ token, user }) => {
  loggedOutOnPurpose = false;
  if (token) localStorage.setItem('token', token);
  if (user) {
    localStorage.setItem('user', JSON.stringify(user));
    if (user.goal) localStorage.setItem('userDomain', user.goal);
    else localStorage.removeItem('userDomain');
  }
  notify();
};

export const clearSession = ({ onPurpose = false } = {}) => {
  loggedOutOnPurpose = onPurpose;
  ['token', 'user', 'userDomain'].forEach((key) => localStorage.removeItem(key));
  notify();
};

const subscribe = (fn) => {
  listeners.add(fn);
  window.addEventListener('storage', fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', fn);
  };
};

export const DOMAINS = {
  JEE: { label: 'JEE', full: 'JEE Main and Advanced', blurb: 'Physics, Chemistry and Maths' },
  NEET: { label: 'NEET', full: 'NEET UG', blurb: 'Biology, Physics and Chemistry' },
  ENGINEERING: { label: 'Engineering', full: 'Engineering degree', blurb: 'DSA, Maths, Web and core subjects' },
};

// A string snapshot, because useSyncExternalStore needs a stable value to compare
const snapshot = () =>
  [getToken() || '', localStorage.getItem('user') || '', localStorage.getItem('userDomain') || ''].join('|');

export const useSession = () => {
  useSyncExternalStore(subscribe, snapshot);
  const user = readUser();
  const stored = localStorage.getItem('userDomain')?.toUpperCase();
  return {
    loggedIn: Boolean(getToken()),
    user,
    hasDomain: Boolean(DOMAINS[stored]),
    domain: DOMAINS[stored] ? stored : 'ENGINEERING',
  };
};
