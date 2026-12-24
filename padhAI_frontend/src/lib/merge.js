// Joins two copies of the same study data, for example from a phone and a laptop.
// Each copy is seen as a map of small pieces (one task, one note, one setting). `base`
// holds a short hash of every piece as it was after the last sync, which tells a piece
// that was deleted here from one that was added there.

// cyrb53: a small, fast hash. It only has to notice changes, not resist attacks.
export const hash = (text) => {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
};

const LISTS = ['tasks', 'notes', 'decks', 'attempts', 'mistakes', 'sessions'];
// Equal times are ordered by id, so every device ends up with the same order
const byId = (a, b) => (a.id < b.id ? -1 : 1);
const newestFirst = (field) => (a, b) => (b[field] || 0) - (a[field] || 0) || byId(a, b);
const oldestFirst = (field) => (a, b) => (a[field] || 0) - (b[field] || 0) || byId(a, b);
const ORDER = {
  tasks: oldestFirst('createdAt'),
  notes: newestFirst('createdAt'),
  decks: newestFirst('createdAt'),
  attempts: oldestFirst('at'),
  sessions: oldestFirst('at'),
  mistakes: newestFirst('at'),
};

const toPieces = (name, value) => {
  if (value === null || value === undefined) return new Map();
  if (LISTS.includes(name)) return new Map(value.map((item) => [String(item.id ?? hash(JSON.stringify(item))), item]));
  if (name === 'chapters') {
    const { marks = {}, extra = {}, hidden = [] } = value;
    return new Map([
      ...Object.entries(marks).map(([id, mark]) => [`marks|${id}`, mark]),
      ...Object.entries(extra).flatMap(([subject, names]) => names.map((chapter) => [`extra|${subject}|${chapter}`, true])),
      ...hidden.map((id) => [`hidden|${id}`, true]),
    ]);
  }
  if (name === 'settings' || name === 'seen') return new Map(Object.entries(value));
  return new Map([['whole', value]]); // matrix and plan only make sense in one piece
};

const fromPieces = (name, pieces) => {
  if (LISTS.includes(name)) return [...pieces.values()];
  if (name === 'chapters') {
    const value = { marks: {}, extra: {}, hidden: [] };
    pieces.forEach((piece, key) => {
      const [kind, ...rest] = key.split('|');
      if (kind === 'marks') value.marks[rest.join('|')] = piece;
      else if (kind === 'hidden') value.hidden.push(rest.join('|'));
      else (value.extra[rest[0]] ||= []).push(rest.slice(1).join('|'));
    });
    return value;
  }
  if (name === 'settings' || name === 'seen') return Object.fromEntries(pieces);
  return pieces.get('whole') ?? null;
};

export const pieceHashes = (name, value) =>
  Object.fromEntries([...toPieces(name, value)].map(([key, piece]) => [key, hash(JSON.stringify(piece))]));

// The same pieces in another order count as the same data. Comparing the text instead would
// make two devices correct each other's order for ever.
export const sameData = (name, a, b) => {
  const [x, y] = [pieceHashes(name, a), pieceHashes(name, b)];
  const keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every((key) => x[key] === y[key]);
};

// Both sides changed the same piece since the last sync
const settle = (name, mine, theirs) => {
  if (name === 'seen') return Math.max(mine, theirs);
  if (name === 'chapters' && typeof mine === 'object') return { ...theirs, ...mine };
  if (name === 'decks') {
    // Keep every card, and for a card on both sides the one that has been learned further
    const cards = new Map(theirs.cards.map((card) => [card.id, card]));
    mine.cards.forEach((card) => {
      const other = cards.get(card.id);
      cards.set(card.id, other && (other.box || 0) > (card.box || 0) ? other : card);
    });
    return { ...mine, cards: [...cards.values()], reviewDays: [...new Set([...(theirs.reviewDays || []), ...(mine.reviewDays || [])])].sort() };
  }
  if (name === 'tasks' && mine.completed !== theirs.completed) return mine.completed ? mine : theirs;
  return mine;
};

export const merge = (name, base = {}, mineValue, theirsValue) => {
  const mine = toPieces(name, mineValue);
  const theirs = toPieces(name, theirsValue);
  const same = (key, piece) => base[key] === hash(JSON.stringify(piece));
  const result = new Map();

  mine.forEach((piece, key) => {
    if (theirs.has(key)) {
      const other = theirs.get(key);
      if (JSON.stringify(other) === JSON.stringify(piece) || same(key, other)) result.set(key, piece);
      else if (same(key, piece)) result.set(key, other);
      else result.set(key, settle(name, piece, other));
      return;
    }
    // Deleted there, unless it is new here or was changed here since
    if (!(key in base) || !same(key, piece)) result.set(key, piece);
  });
  theirs.forEach((piece, key) => {
    if (mine.has(key)) return;
    if (!(key in base) || !same(key, piece)) result.set(key, piece);
  });

  const value = fromPieces(name, result);
  return ORDER[name] ? value.sort(ORDER[name]) : value;
};
