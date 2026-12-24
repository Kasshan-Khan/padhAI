import { askAi } from './ai';
import { EMPTY } from './progress';
import { setStore, uid } from './store';

export const newCard = (front = '', back = '') => ({ id: uid(), front, back, box: 0, due: '' });

export const addDeck = (title, cards, subject = '') => {
  const deck = { id: uid(), title: title || 'New deck', subject, cards, reviewDays: [], createdAt: Date.now() };
  setStore('decks', (list) => [deck, ...list], EMPTY);
  return deck;
};

// Reads cards pasted as lines: "question - answer", "question: answer", or two columns
// copied from a spreadsheet, Anki or Quizlet. A tab always wins, because it cannot be
// part of the question.
const SEPARATORS = ['\t', '::', '|', ' = ', ' – ', ' — ', ' - ', ': '];

export const parseCards = (text) => {
  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean);
  const cards = [];
  let skipped = 0;
  lines.forEach((line) => {
    const separator = SEPARATORS.find((s) => line.indexOf(s) > 0);
    const at = separator ? line.indexOf(separator) : -1;
    const front = line.slice(0, at).trim();
    const back = separator ? line.slice(at + separator.length).trim() : '';
    if (at > 0 && front && back) cards.push({ front: front.slice(0, 500), back: back.slice(0, 1000) });
    else skipped += 1;
  });
  return { cards: cards.slice(0, 500), skipped };
};

// Two columns with a tab between them, which Anki and spreadsheets can open
export const deckAsText = (deck) =>
  deck.cards.map((c) => [c.front, c.back].map((side) => side.replace(/\s+/g, ' ')).join('\t')).join('\n');

export const generateDeck = async (request, title) => {
  const { data } = await askAi('/flashcards/generate', request);
  return addDeck(title || data.title, data.cards.map((c) => newCard(c.front, c.back)));
};
