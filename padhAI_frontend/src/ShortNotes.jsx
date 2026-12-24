import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Icon from './components/Icon';
import Markdown from './components/Markdown';
import Quiz from './components/Quiz';
import { Busy, EmptyState, ErrorNote, PageHeader, Segmented } from './components/ui';
import { askAi } from './lib/ai';
import { generateDeck } from './lib/decks';
import { downloadFile, fileName, readStudyFile } from './lib/files';
import { addNote, titleFrom } from './lib/notes';
import { EMPTY } from './lib/progress';
import { useStore } from './lib/store';
import { toast } from './lib/toast';
import { useVisitState } from './lib/useVisit';

const SOURCES = [
  { value: 'youtube', label: 'YouTube' },
  { value: 'file', label: 'PDF or Word' },
  { value: 'text', label: 'Text' },
];

const videoId = (url) => url.match(/(?:youtu\.be\/|\/(?:embed|shorts|live|v)\/|[?&]v=)([\w-]{11})/)?.[1];

const fileSize = (bytes) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

const when = (at) => new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const NoteView = ({ note, onBack, onChange, onDelete, onQuiz }) => {
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.content);
  const [busy, setBusy] = useState('');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(note.content);
      toast('Copied', { type: 'success' });
    } catch {
      toast('Your browser blocked copying. Use Download instead.', { type: 'error' });
    }
  };

  const makeCards = async () => {
    setBusy('cards');
    try {
      const deck = await generateDeck({ text: note.content.slice(0, 30_000), count: 12 }, note.title);
      navigate(`/flashcards?deck=${deck.id}`);
    } catch (err) {
      toast(err.message, { type: 'error' });
      setBusy('');
    }
  };

  const makeQuiz = async () => {
    setBusy('quiz');
    try {
      const { data } = await askAi('/quiz/generate', { text: note.content.slice(0, 30_000), count: 8 });
      onQuiz(data.questions.map((q) => ({ ...q, subject: 'NOTES', topic: note.title })));
    } catch (err) {
      toast(err.message, { type: 'error' });
      setBusy('');
    }
  };

  return (
    <article className="max-w-3xl mx-auto">
      <h1 className="sr-only">{note.title}</h1>
      <div className="no-print flex flex-wrap items-center gap-1 mb-5 -ml-3">
        <button className="btn btn-ghost btn-sm" onClick={onBack}><Icon name="back" size={18} /> All notes</button>
        <span className="flex-1" />
        <button className="btn btn-ghost btn-sm" onClick={copy}><Icon name="copy" size={17} /> Copy</button>
        <button className="btn btn-ghost btn-sm" onClick={() => downloadFile(fileName(note.title, 'md'), note.content, 'text/markdown')}><Icon name="download" size={17} /> Download</button>
        <button className="btn btn-ghost btn-sm" onClick={() => window.print()}><Icon name="print" size={17} /> Print</button>
        <button className="btn btn-ghost btn-sm" onClick={() => { setDraft(note.content); setEditing(!editing); }}><Icon name="edit" size={17} /> {editing ? 'Cancel' : 'Edit'}</button>
        <button className="btn btn-ghost btn-sm" onClick={onDelete}><Icon name="trash" size={17} /> Delete</button>
      </div>

      {editing ? (
        <div>
          <textarea className="field font-mono text-[0.95rem] min-h-[60vh]" aria-label="Edit notes in Markdown" value={draft} onChange={(e) => setDraft(e.target.value)} />
          <button className="btn btn-primary mt-3" onClick={() => { onChange({ content: draft, title: titleFrom(draft, note.title) }); setEditing(false); toast('Saved', { type: 'success' }); }}>Save changes</button>
        </div>
      ) : (
        <div className="sheet p-6 sm:p-10">
          <Markdown className="text-[1.1rem]">{note.content}</Markdown>
        </div>
      )}

      {!editing && (
        <div className="no-print mt-5 flex flex-wrap items-center gap-2">
          <button className="btn btn-primary" onClick={makeCards} disabled={Boolean(busy)}>{busy === 'cards' ? <Busy>Making flashcards</Busy> : <><Icon name="cards" /> Make flashcards</>}</button>
          <button className="btn btn-outline" onClick={makeQuiz} disabled={Boolean(busy)}>{busy === 'quiz' ? <Busy>Writing questions</Busy> : <><Icon name="practice" /> Quiz me on this</>}</button>
          {note.url && <a className="btn btn-outline" href={note.url} target="_blank" rel="noopener noreferrer">Watch the video <Icon name="external" size={17} /></a>}
          <span className="muted ml-1">Saved {when(note.createdAt)}</span>
        </div>
      )}
    </article>
  );
};

const ShortNotes = () => {
  const [params, setParams] = useSearchParams();
  const [notes, setNotes] = useStore('notes', EMPTY);
  const [source, setSource] = useState('youtube');
  const [link, setLink] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const picker = useRef(null);

  const [quiz, setQuiz] = useVisitState();
  const open = notes.find((n) => n.id === params.get('note'));
  const back = () => setParams({});

  const save = (content, extra, fallbackTitle) => {
    setParams({ note: addNote(content, extra, fallbackTitle).id });
    window.scrollTo(0, 0);
  };

  const generate = async (e) => {
    e.preventDefault();
    setError('');
    if (source === 'youtube' && !videoId(link)) {
      setError('Paste a link to a single YouTube video, like https://www.youtube.com/watch?v=…');
      return;
    }
    if (source === 'file' && !file) {
      setError('Choose a file first.');
      return;
    }
    setBusy(true);
    try {
      if (source === 'youtube') {
        const data = await askAi('/transcript/summary', { youtube_url: link.trim() });
        save(data.summary, { source: 'YouTube', url: `https://www.youtube.com/watch?v=${videoId(link)}`, videoId: videoId(link) }, 'Lecture notes');
        setLink('');
      } else {
        const { trimmed, ...body } = source === 'file' ? await readStudyFile(file) : { text };
        const data = await askAi('/notes/generate', body);
        save(data.notes, { source: source === 'file' ? file.name : 'Pasted text' }, source === 'file' ? file.name.replace(/\.\w+$/, '') : 'Study notes');
        if (trimmed) toast('That file was long, so the notes cover the first part of it.');
        setText('');
        setFile(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = (note) => {
    setNotes((list) => list.filter((n) => n.id !== note.id));
    back();
    toast('Note deleted', { action: { label: 'Undo', run: () => setNotes((list) => [note, ...list].sort((a, b) => b.createdAt - a.createdAt)) } });
  };

  if (open && quiz) {
    return <Quiz key={quiz.key} title={open.title} subject="NOTES" questions={quiz.questions} onExit={() => setQuiz(null)} onRetry={() => setQuiz({ ...quiz, key: Date.now() })} />;
  }

  if (open) {
    return <NoteView key={open.id} note={open} onQuiz={(questions) => setQuiz({ questions, key: Date.now() })} onBack={back} onDelete={() => remove(open)} onChange={(change) => setNotes((list) => list.map((n) => (n.id === open.id ? { ...n, ...change } : n)))} />;
  }

  const shown = notes.filter((n) => `${n.title} ${n.content}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      <PageHeader title="Notes maker">Give Banku a lecture, a chapter or your own rough notes. You get clean revision notes back.</PageHeader>

      <form onSubmit={generate} className="sheet p-5 sm:p-7">
        <Segmented label="Source" options={SOURCES} value={source} onChange={(value) => { setSource(value); setError(''); }} />

        <div className="mt-5">
          {source === 'youtube' && (
            <>
              <label className="label-text-strong" htmlFor="yt">Lecture link</label>
              <input id="yt" type="url" inputMode="url" className="field text-lg" placeholder="https://www.youtube.com/watch?v=…" value={link} onChange={(e) => setLink(e.target.value)} />
              <p className="muted mt-1.5">The video needs captions. English and Hindi work best.</p>
            </>
          )}

          {source === 'file' && (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); setFile(e.dataTransfer.files[0] || null); setError(''); }}
              className="rounded-2xl border-[1.5px] border-dashed border-base-content/40 px-5 py-8 text-center"
            >
              <input ref={picker} type="file" accept=".pdf,.docx,.txt,.md" className="sr-only" id="material" onChange={(e) => { setFile(e.target.files[0] || null); setError(''); }} />
              {file ? (
                <p className="text-lg font-semibold break-all">{file.name} <span className="muted font-normal">({fileSize(file.size)})</span></p>
              ) : (
                <p className="text-lg">Drop a chapter here</p>
              )}
              <button type="button" className="btn btn-outline btn-sm mt-3" onClick={() => picker.current.click()}><Icon name="upload" size={17} /> {file ? 'Choose another' : 'Choose a file'}</button>
              <p className="muted mt-3">PDF up to 8 MB, Word, .txt or .md</p>
            </div>
          )}

          {source === 'text' && (
            <>
              <label className="label-text-strong" htmlFor="raw">Your text</label>
              <textarea id="raw" rows="8" className="field" placeholder="Paste a chapter, an article or your rough class notes" value={text} onChange={(e) => setText(e.target.value)} maxLength={60000} />
            </>
          )}
        </div>

        <div className="mt-5 space-y-3">
          <ErrorNote>{error}</ErrorNote>
          <button className="btn btn-primary btn-lg w-full sm:w-auto" disabled={busy}>{busy ? <Busy>Reading and writing notes</Busy> : <><Icon name="spark" /> Make notes</>}</button>
          {busy && <p className="muted" role="status">This usually takes 10 to 30 seconds. Long lectures take longer.</p>}
        </div>
      </form>

      <section className="mt-11">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h2 className="text-2xl font-bold">Your notes</h2>
          {notes.length > 3 && <input type="search" className="field w-full sm:w-72 py-2" placeholder="Search your notes" aria-label="Search your notes" value={query} onChange={(e) => setQuery(e.target.value)} />}
        </div>
        {notes.length === 0 ? (
          <EmptyState title="Your notes will be kept here">Make your first set above, then come back to revise them whenever you like.</EmptyState>
        ) : shown.length === 0 ? (
          <p className="muted py-6">Nothing matches “{query}”.</p>
        ) : (
          <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-5">
            {shown.map((note) => (
              <li key={note.id}>
                <button onClick={() => { setParams({ note: note.id }); window.scrollTo(0, 0); }} className="sheet press w-full h-full text-left overflow-hidden flex flex-col">
                  {note.videoId && <img src={`https://i.ytimg.com/vi/${note.videoId}/mqdefault.jpg`} alt="" loading="lazy" className="w-full aspect-video object-cover" />}
                  <span className="block p-4 flex-1">
                    <span className="block font-display font-bold text-lg leading-snug">{note.title}</span>
                    <span className="block muted mt-1 truncate">{note.source || 'From chat'}, {when(note.createdAt)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
};

export default ShortNotes;
