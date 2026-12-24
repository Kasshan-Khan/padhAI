import { EMPTY } from './progress';
import { setStore, uid } from './store';

export const titleFrom = (markdown, fallback) => {
  const heading = markdown.match(/^#{1,3}\s+(.+)$/m)?.[1];
  return (heading || fallback).replace(/[*_`#]/g, '').trim().slice(0, 100);
};

export const addNote = (content, extra, fallbackTitle) => {
  const note = { id: uid(), title: titleFrom(content, fallbackTitle), content, createdAt: Date.now(), ...extra };
  setStore('notes', (list) => [note, ...list], EMPTY);
  return note;
};
