import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Icon from './components/Icon';
import { BubbleRow, Busy, Dialog, EmptyState, ErrorNote, PageHeader } from './components/ui';
import { dayKey } from './lib/dates';
import { addDeck, deckAsText, generateDeck, newCard, parseCards } from './lib/decks';
import { downloadFile, fileName } from './lib/files';
import { mathText } from './lib/mathText';
import { BOX_GAPS, dueCards, EMPTY, scheduleCard } from './lib/progress';
import { useStore } from './lib/store';
import { tileStyle } from './lib/tiles';
import { toast } from './lib/toast';
import { useVisitState } from './lib/useVisit';

const RATINGS = [
  { value: 'again', label: 'Forgot', className: 'btn-outline' },
  { value: 'good', label: 'Got it', className: 'btn-primary' },
  { value: 'easy', label: 'Easy', className: 'btn-outline' },
];

const Review = ({ deck, cards, onRate, onDone }) => {
  const [queue, setQueue] = useState(cards);
  const [shown, setShown] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [forgot, setForgot] = useState(0);
  const card = queue[0];

  const rate = useCallback((rating) => {
    onRate(card, rating);
    setReviewed((n) => n + 1);
    if (rating === 'again') setForgot((n) => n + 1);
    // Forgotten cards come back at the end of this session
    setQueue(([first, ...rest]) => (rating === 'again' ? [...rest, first] : rest));
    setShown(false);
  }, [card, onRate]);

  useEffect(() => {
    if (!card) return undefined;
    const onKey = (e) => {
      if (/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName) && e.key !== '1' && e.key !== '2' && e.key !== '3') return;
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setShown((s) => !s);
      } else if (shown && '123'.includes(e.key)) rate(RATINGS[Number(e.key) - 1].value);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [card, shown, rate]);

  if (!card) {
    return (
      <div className="max-w-xl mx-auto">
        <EmptyState title="Deck done for today" action={<button className="btn btn-primary" onClick={onDone}>Back to the deck</button>}>
          {forgot ? `You went through ${cards.length} ${cards.length === 1 ? 'card' : 'cards'} and repeated ${forgot}.` : `${cards.length} ${cards.length === 1 ? 'card' : 'cards'}, all remembered.`} They come back when you are about to forget them.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-4 mb-5">
        <button className="btn btn-ghost btn-sm -ml-3" onClick={onDone}><Icon name="back" size={18} /> Stop</button>
        <h1 className="flex-1 text-xl font-bold truncate">{deck.title}</h1>
        <p className="muted tabular-nums">{queue.length} left</p>
      </div>

      <button
        type="button"
        onClick={() => setShown(!shown)}
        className="sheet press w-full min-h-[19rem] p-7 sm:p-10 grid place-content-center text-center"
        aria-label={shown ? 'Hide the answer' : 'Show the answer'}
      >
        <span className={`block font-bold leading-snug ${shown ? 'text-xl muted' : 'text-[1.9rem]'}`}>{mathText(card.front)}</span>
        {shown && <span className="block mt-6 pt-6 border-t border-base-300 text-[1.45rem] leading-snug animate-fade-in-up whitespace-pre-wrap">{mathText(card.back)}</span>}
      </button>

      <div className="mt-5 min-h-[5.5rem]">
        {shown ? (
          <div className="grid grid-cols-3 gap-2.5">
            {RATINGS.map((r) => (
              <button key={r.value} className={`btn btn-lg h-auto py-3 flex-col gap-0.5 ${r.className}`} onClick={() => rate(r.value)}>
                {r.label}
                <span className="text-sm font-sans font-normal">{r.value === 'again' ? 'this session' : (() => {
                  const gap = BOX_GAPS[scheduleCard(card, r.value).box];
                  return gap === 1 ? 'tomorrow' : `in ${gap} days`;
                })()}</span>
              </button>
            ))}
          </div>
        ) : (
          <button className="btn btn-primary btn-lg w-full" onClick={() => setShown(true)}>Show answer</button>
        )}
      </div>
      <p className="hidden sm:block text-center muted">{reviewed > 0 ? `${reviewed} reviewed. ` : ''}Space flips the card. 1, 2 and 3 rate it.</p>
    </div>
  );
};

const CardForm = ({ initial, onSave, onCancel }) => {
  const [front, setFront] = useState(initial?.front || '');
  const [back, setBack] = useState(initial?.back || '');
  return (
    <form
      className="grid sm:grid-cols-2 gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!front.trim() || !back.trim()) return;
        onSave(front.trim(), back.trim());
        setFront('');
        setBack('');
      }}
    >
      <textarea rows="2" className="field" placeholder="Question" aria-label="Question" value={front} onChange={(e) => setFront(e.target.value)} />
      <textarea rows="2" className="field" placeholder="Answer" aria-label="Answer" value={back} onChange={(e) => setBack(e.target.value)} />
      <div className="sm:col-span-2 flex gap-2">
        <button className="btn btn-sm btn-primary" disabled={!front.trim() || !back.trim()}>{initial ? 'Save card' : 'Add card'}</button>
        {onCancel && <button type="button" className="btn btn-sm btn-ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
};

const PasteCards = ({ open, onClose, onAdd }) => {
  const [text, setText] = useState('');
  const { cards, skipped } = parseCards(text);
  return (
    <Dialog open={open} onClose={onClose} title="Paste many cards" wide>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onAdd(cards); setText(''); }}>
        <div>
          <label className="label-text-strong" htmlFor="paste-cards">One card on each line, question first</label>
          <textarea id="paste-cards" rows="9" className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder={'SI unit of capacitance - farad\nPowerhouse of the cell: mitochondrion'} autoFocus />
          <p className="muted mt-2" aria-live="polite">
            {!text.trim() ? 'Put a dash, a colon or a tab between the question and the answer. Two columns copied from a spreadsheet, Anki or Quizlet work too.' : `${cards.length} ${cards.length === 1 ? 'card' : 'cards'} ready.${skipped ? ` ${skipped} ${skipped === 1 ? 'line has' : 'lines have'} no answer and will be left out.` : ''}`}
          </p>
        </div>
        {cards[0] && <p className="rounded-2xl bg-base-200 px-4 py-3"><strong>{mathText(cards[0].front)}</strong><br />{mathText(cards[0].back)}</p>}
        <button className="btn btn-primary w-full" disabled={!cards.length}>Add {cards.length || ''} {cards.length === 1 ? 'card' : 'cards'}</button>
      </form>
    </Dialog>
  );
};

const DeckView = ({ deck, onBack, onUpdate, onDelete, onReview }) => {
  const [editing, setEditing] = useState(null);
  const [pasting, setPasting] = useState(false);
  const due = dueCards(deck).length;
  const setCards = (fn) => onUpdate({ cards: fn(deck.cards) });

  return (
    <div className="max-w-3xl mx-auto">
      <button className="btn btn-ghost btn-sm -ml-3 mb-3" onClick={onBack}><Icon name="back" size={18} /> All decks</button>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div className="flex-1 min-w-[14rem]">
          <input className="w-full bg-transparent font-display text-3xl font-bold rounded-md -ml-1 px-1 hover:bg-base-300/40 focus:bg-base-100" aria-label="Deck name" defaultValue={deck.title} key={deck.title} onBlur={(e) => e.target.value.trim() && onUpdate({ title: e.target.value.trim() })} />
          <p className="muted mt-1">{deck.cards.length} cards, {due ? `${due} due now` : 'none due today'}</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-primary" disabled={!deck.cards.length} onClick={() => onReview(due ? 'due' : 'all')}><Icon name="play" size={16} /> {due ? `Review ${due}` : 'Review anyway'}</button>
          <button className="btn btn-ghost btn-circle" aria-label="Delete deck" title="Delete deck" onClick={onDelete}><Icon name="trash" /></button>
        </div>
      </div>

      <div className="sheet p-4 mb-3"><CardForm onSave={(front, back) => setCards((cards) => [newCard(front, back), ...cards])} /></div>
      <div className="flex flex-wrap gap-1 mb-5">
        <button className="btn btn-sm btn-ghost" onClick={() => setPasting(true)}><Icon name="plus" size={17} /> Paste many cards</button>
        {deck.cards.length > 0 && <button className="btn btn-sm btn-ghost" onClick={() => downloadFile(fileName(deck.title, 'txt'), deckAsText(deck), 'text/plain')}><Icon name="download" size={17} /> Download for Anki</button>}
      </div>
      <PasteCards
        open={pasting}
        onClose={() => setPasting(false)}
        onAdd={(cards) => {
          setCards((old) => [...cards.map((c) => newCard(c.front, c.back)), ...old]);
          setPasting(false);
          toast(`Added ${cards.length} ${cards.length === 1 ? 'card' : 'cards'}`, { type: 'success' });
        }}
      />

      <ul className="sheet px-5 divide-y divide-base-300 empty:hidden">
        {deck.cards.map((card) => (
          <li key={card.id} className="py-4">
            {editing === card.id ? (
              <CardForm initial={card} onCancel={() => setEditing(null)} onSave={(front, back) => { setCards((cards) => cards.map((c) => (c.id === card.id ? { ...c, front, back } : c))); setEditing(null); }} />
            ) : (
              <div className="flex gap-3">
                <div className="flex-1 min-w-0 break-words">
                  <p className="font-semibold text-lg leading-snug">{mathText(card.front)}</p>
                  <p className="muted whitespace-pre-wrap">{mathText(card.back)}</p>
                </div>
                <div className="hidden sm:block pt-1.5"><BubbleRow total={5} filled={card.box || 0} size="0.7rem" label={`Memory level ${card.box || 0} of 5`} /></div>
                <button className="btn btn-ghost btn-sm btn-circle" aria-label="Edit card" onClick={() => setEditing(card.id)}><Icon name="edit" size={17} /></button>
                <button className="btn btn-ghost btn-sm btn-circle" aria-label="Delete card" onClick={() => setCards((cards) => cards.filter((c) => c.id !== card.id))}><Icon name="trash" size={17} /></button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

const NewDeck = ({ open, onClose, onCreated }) => {
  const [topic, setTopic] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const withAi = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onCreated(await generateDeck({ topic: topic.trim(), count: 12 }));
      setTopic('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="New deck">
      <form onSubmit={withAi} className="space-y-4">
        <div>
          <label className="label-text-strong" htmlFor="deck-topic">Topic</label>
          <input id="deck-topic" className="field" placeholder="Organic named reactions" value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={80} autoFocus required />
        </div>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn btn-primary w-full" disabled={busy || !topic.trim()}>{busy ? <Busy>Writing cards</Busy> : <><Icon name="spark" /> Write 12 cards for me</>}</button>
        <button type="button" className="btn btn-outline w-full" disabled={busy || !topic.trim()} onClick={() => { onCreated(addDeck(topic.trim(), [])); setTopic(''); }}>Start empty and add my own</button>
      </form>
    </Dialog>
  );
};

const DECK_TONES = ['sand', 'sage', 'peach', 'clay'];

const Flashcards = () => {
  const [params, setParams] = useSearchParams();
  const [decks, setDecks] = useStore('decks', EMPTY);
  const [creating, setCreating] = useState(false);
  const [session, setSession] = useVisitState();
  const deck = decks.find((d) => d.id === params.get('deck'));

  const update = useCallback((id, change) => setDecks((list) => list.map((d) => (d.id === id ? { ...d, ...(typeof change === 'function' ? change(d) : change) } : d))), [setDecks]);

  const deckId = deck?.id;
  const rate = useCallback((card, rating) => {
    update(deckId, (d) => ({
      cards: d.cards.map((c) => (c.id === card.id ? scheduleCard(c, rating) : c)),
      reviewDays: [...new Set([...(d.reviewDays || []), dayKey()])].slice(-400),
    }));
  }, [deckId, update]);

  const remove = () => {
    setDecks((list) => list.filter((d) => d.id !== deck.id));
    setParams({});
    toast('Deck deleted', { action: { label: 'Undo', run: () => setDecks((list) => [deck, ...list]) } });
  };

  if (deck && session) return <Review key={session.key} deck={deck} cards={session.cards} onRate={rate} onDone={() => setSession(null)} />;

  if (deck) {
    return (
      <DeckView
        deck={deck}
        onBack={() => setParams({})}
        onUpdate={(change) => update(deck.id, change)}
        onDelete={remove}
        onReview={(which) => { window.scrollTo(0, 0); setSession({ key: Date.now(), cards: which === 'due' ? dueCards(deck) : deck.cards }); }}
      />
    );
  }

  return (
    <>
      <PageHeader title="Flashcards" actions={<button className="btn btn-primary" onClick={() => setCreating(true)}><Icon name="plus" /> New deck</button>}>
        Cards you know come back later. Cards you forget come back sooner.
      </PageHeader>

      {decks.length === 0 ? (
        <EmptyState title="No decks yet" action={<button className="btn btn-primary" onClick={() => setCreating(true)}>Make a deck</button>}>
          Start from a topic, or open any of your notes and choose Make flashcards.
        </EmptyState>
      ) : (
        <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-5">
          {decks.map((d, i) => {
            const due = dueCards(d).length;
            const known = d.cards.filter((c) => (c.box || 0) >= 3).length;
            return (
              <li key={d.id}>
                <button onClick={() => setParams({ deck: d.id })} className="tile press w-full h-full min-h-[9.5rem] flex flex-col text-left p-6" style={tileStyle(DECK_TONES[(decks.length - 1 - i) % DECK_TONES.length])}>
                  <span className="block font-bold text-2xl leading-tight">{d.title}</span>
                  <span className="block mt-1">{d.cards.length} cards, {known} learned</span>
                  <span className="block mt-auto pt-4 font-bold text-lg">{due ? `${due} due now` : 'Nothing due'}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <NewDeck open={creating} onClose={() => setCreating(false)} onCreated={(d) => { setCreating(false); setParams({ deck: d.id }); }} />
    </>
  );
};

export default Flashcards;
