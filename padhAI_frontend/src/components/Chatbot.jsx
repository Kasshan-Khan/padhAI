import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import bankuFace from '../assets/brand/banku-face.webp';
import { aiLanguage, askAi } from '../lib/ai';
import { addNote } from '../lib/notes';
import { readPhoto } from '../lib/photo';
import { EMPTY } from '../lib/progress';
import { useSession } from '../lib/session';
import { useStore } from '../lib/store';
import { toast } from '../lib/toast';
import Icon from './Icon';
import Markdown from './Markdown';

const SUGGESTIONS = {
  JEE: ['How do I revise rotational motion?', 'Explain hybridisation simply', 'Plan my last 30 days'],
  NEET: ['Explain the Krebs cycle simply', 'How do I remember plant kingdom?', 'Plan my last 30 days'],
  ENGINEERING: ['Explain dynamic programming', 'What is a deadlock?', 'How do I prepare for placements?'],
};
const HIDDEN_ON = ['/login', '/signup', '/domain-selection'];
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

const plain = (markdown) => markdown.replace(/```[\s\S]*?```/g, ' ').replace(/[*#`>|_]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

const hush = () => window.speechSynthesis?.cancel();

const speak = (text) => {
  if (!window.speechSynthesis) return;
  hush();
  const utterance = new SpeechSynthesisUtterance(plain(text));
  const voices = window.speechSynthesis.getVoices();
  const hindi = /[\u0900-\u097F]/.test(text) && voices.find((v) => v.lang === 'hi-IN');
  utterance.voice = hindi || voices.find((v) => v.lang === 'en-IN') || voices.find((v) => v.lang.startsWith('en')) || null;
  window.speechSynthesis.speak(utterance);
};

const Chatbot = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { domain, hasDomain, loggedIn } = useSession();
  const [messages, setMessages] = useStore('chat', EMPTY);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [voice, setVoice] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [retryPhoto, setRetryPhoto] = useState(null);
  const picker = useRef(null);
  const recognition = useRef(null);
  const list = useRef(null);
  const field = useRef(null);
  const busyRef = useRef(false);
  const voiceRef = useRef(false);

  const send = useCallback(async (value, image = null) => {
    const text = value.trim();
    if ((!text && !image) || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setInput('');
    setPhoto(null);
    let history = [];
    setMessages((current) => {
      history = current.filter((m) => !m.failed);
      // Only a small copy of the photo is kept, so the browser's storage does not fill up
      return [...current, { sender: 'user', text, ...(image && { thumb: image.thumb }) }].slice(-60);
    });
    try {
      const data = image
        ? await askAi('/chat/photo', { message: text.slice(0, 4000), image: { mime: image.mime, data: image.data } })
        : await askAi('/chat', {
          message: text.slice(0, 4000),
          goal: hasDomain ? domain : undefined,
          history: history.slice(-12).map((m) => ({ role: m.sender === 'user' ? 'user' : 'assistant', text: m.text || 'Sent a photo of a question.' })),
        });
      setMessages((current) => [...current, { sender: 'ai', text: data.reply }]);
      if (voiceRef.current) speak(data.reply);
    } catch (error) {
      setMessages((current) => [...current, { sender: 'ai', text: error.message, failed: true, retry: text }]);
      setRetryPhoto(image);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [domain, hasDomain, setMessages]);

  useEffect(() => {
    const onAsk = (e) => {
      setOpen(true);
      send(e.detail);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('padhai:ask', onAsk);
    window.addEventListener('padhai:chat', onOpen);
    return () => {
      window.removeEventListener('padhai:ask', onAsk);
      window.removeEventListener('padhai:chat', onOpen);
    };
  }, [send]);

  useEffect(() => {
    if (!open) {
      hush();
      recognition.current?.abort();
      return undefined;
    }
    field.current?.focus({ preventScroll: true });
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Show the start of a new answer, not its end
  useEffect(() => {
    const box = list.current;
    if (!box) return;
    const last = box.querySelector('[data-message]:last-of-type');
    const isAnswer = messages.at(-1)?.sender === 'ai';
    box.scrollTop = isAnswer && last && last.offsetHeight > box.clientHeight * 0.7 ? last.offsetTop - 70 : box.scrollHeight;
  }, [messages, busy, open]);

  const addPhoto = async (file) => {
    if (!file) return;
    try {
      setPhoto(await readPhoto(file));
      field.current?.focus();
    } catch (error) {
      toast(error.message, { type: 'error' });
    }
  };

  // The question becomes the title, so the note can be found again
  const saveAnswer = (index) => {
    const question = messages[index - 1]?.text.split('\n')[0].trim() || 'Answer from Banku';
    const note = addNote(messages[index].text, {}, question);
    setMessages((list) => list.map((m, i) => (i === index ? { ...m, saved: true } : m)));
    toast('Saved to your notes', { type: 'success', action: { label: 'Open', run: () => { navigate(`/short-notes?note=${note.id}`); setOpen(false); } } });
  };

  const copyAnswer = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast('Copied', { type: 'success' });
    } catch {
      toast('Your browser did not allow copying.', { type: 'error' });
    }
  };

  const toggleListening = () => {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const session = new SpeechRecognition();
    session.lang = aiLanguage() === 'hindi' ? 'hi-IN' : 'en-IN';
    session.interimResults = true;
    session.onstart = () => setListening(true);
    session.onresult = (e) => setInput([...e.results].map((r) => r[0].transcript).join(''));
    session.onerror = (e) => {
      if (e.error === 'not-allowed') toast('Allow the microphone in your browser to talk to Banku.', { type: 'error' });
    };
    session.onend = () => setListening(false);
    recognition.current = session;
    session.start();
  };

  if (HIDDEN_ON.includes(pathname)) return null;

  if (!open) {
    // Inside the app, phones have a bar at the bottom, so the button sits above it
    const place = loggedIn && pathname !== '/' ? 'bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-6 w-14 h-14 lg:w-16 lg:h-16' : 'bottom-6 w-16 h-16';
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`no-print fixed right-4 sm:right-6 z-50 ${place} rounded-full bg-sand shadow-pop hover:scale-105 transition-transform overflow-hidden`}
        aria-label="Ask Banku, your AI tutor"
      >
        <img src={bankuFace} alt="" width="160" height="160" className="w-full h-full object-contain p-1" />
      </button>
    );
  }

  return (
    <section
      className={`no-print fixed z-[70] inset-x-0 bottom-0 top-10 sm:top-auto sm:left-auto sm:right-6 sm:bottom-6 sm:w-[25rem] sm:h-[min(38rem,calc(100vh-3rem))] flex flex-col rounded-t-card sm:rounded-card overflow-hidden bg-base-100 border border-base-300 shadow-pop animate-fade-in-up`}
      role="dialog"
      aria-label="Chat with Banku"
    >
      <header className="flex items-center gap-3 bg-sage pl-4 pr-2 py-2.5">
        <img src={bankuFace} alt="" width="160" height="160" className="w-10 h-10" />
        <div className="flex-1 leading-tight">
          <h2 className="font-bold text-lg">Banku</h2>
          <p className="text-sm muted">AI tutor. Check important facts.</p>
        </div>
        {messages.length > 0 && (
          <button type="button" className="btn btn-sm btn-ghost btn-circle" aria-label="Clear chat" title="Clear chat" disabled={busy} onClick={() => { const old = messages; hush(); setMessages([]); toast('Chat cleared', { action: { label: 'Undo', run: () => setMessages(old) } }); }}><Icon name="trash" size={18} /></button>
        )}
        {window.speechSynthesis && (
          <button type="button" className="btn btn-sm btn-ghost btn-circle" aria-pressed={voice} aria-label="Read answers aloud" title={voice ? 'Reading answers aloud' : 'Read answers aloud'} onClick={() => { voiceRef.current = !voice; setVoice(!voice); hush(); }}><Icon name={voice ? 'volume' : 'mute'} size={18} /></button>
        )}
        <button type="button" className="btn btn-sm btn-ghost btn-circle" aria-label="Close chat" onClick={() => setOpen(false)}><Icon name="close" /></button>
      </header>

      <div ref={list} className="relative flex-1 overflow-y-auto px-4 py-4 space-y-3" aria-live="polite">
        {messages.length === 0 && (
          <div>
            <p className="text-lg">Hi, I am Banku. Ask me about a concept, a formula or how to plan your study.</p>
            <div className="mt-4 space-y-3">
              {loggedIn && (
                <button type="button" onClick={() => picker.current.click()} className="option option-chosen w-full gap-3 px-4 py-2.5">
                  <Icon name="camera" className="text-primary" /> Send a photo of a question
                </button>
              )}
              {SUGGESTIONS[domain].map((s) => (
                <button key={s} type="button" onClick={() => send(s)} className="option w-full px-4 py-2.5">{s}</button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} data-message className={m.sender === 'user' ? 'ml-10 rounded-[16px] rounded-br-[4px] bg-primary text-primary-content px-4 py-2.5 w-fit max-w-[85%] !ml-auto whitespace-pre-wrap break-words' : `mr-4 rounded-[16px] rounded-bl-[4px] px-4 py-3 w-fit max-w-[92%] break-words ${m.failed ? 'bg-error/10 border border-error/40' : 'bg-base-200'}`}>
            {m.thumb && <img src={m.thumb} alt="The photo you sent" className={`rounded-2xl max-h-44 w-auto ${m.text ? 'mb-2' : ''}`} />}
            {m.sender === 'user' ? m.text : <Markdown>{m.text}</Markdown>}
            {m.failed && i === messages.length - 1 && (m.retry || retryPhoto) && (
              <button type="button" className="btn btn-sm btn-outline mt-2" onClick={() => { setMessages((list) => list.slice(0, -2)); send(m.retry, retryPhoto); }}>Try again</button>
            )}
            {m.sender === 'ai' && !m.failed && (
              <div className="flex gap-1 mt-2 -ml-2 -mb-1">
                {loggedIn && <button type="button" className="btn btn-xs btn-ghost text-sm" disabled={m.saved} onClick={() => saveAnswer(i)}><Icon name={m.saved ? 'check' : 'notes'} size={15} /> {m.saved ? 'Saved' : 'Save to notes'}</button>}
                <button type="button" className="btn btn-xs btn-ghost text-sm" onClick={() => copyAnswer(m.text)}><Icon name="copy" size={15} /> Copy</button>
              </div>
            )}
          </div>
        ))}
        {busy && (
          <div className="w-fit rounded-[16px] rounded-bl-[4px] bg-base-200 px-4 py-3" role="status">
            <span className="loading loading-dots loading-sm" /><span className="sr-only">Banku is thinking</span>
          </div>
        )}
      </div>

      {photo && (
        <div className="flex items-center gap-3 border-t border-base-300 px-4 pt-3">
          <img src={photo.thumb} alt="Photo to send" className="h-16 w-auto rounded-[8px] border border-base-300" />
          <p className="flex-1 muted text-[0.95rem]">Add a message, or just send it.</p>
          <button type="button" className="btn btn-sm btn-ghost btn-circle" aria-label="Remove photo" onClick={() => setPhoto(null)}><Icon name="close" size={18} /></button>
        </div>
      )}
      <form className={`flex items-end gap-1.5 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${photo ? '' : 'border-t border-base-300'}`} onSubmit={(e) => { e.preventDefault(); send(input, photo); }}>
        {loggedIn && (
          <>
            <input ref={picker} type="file" accept="image/*" className="hidden" aria-hidden="true" tabIndex={-1} onChange={(e) => { addPhoto(e.target.files[0]); e.target.value = ''; }} />
            <button type="button" className="btn btn-circle btn-ghost" aria-label="Send a photo of a question" title="Send a photo of a question" disabled={busy} onClick={() => picker.current.click()}><Icon name="camera" size={22} /></button>
          </>
        )}
        <textarea
          ref={field}
          rows={Math.min(4, input.split('\n').length + Math.floor(input.length / 38))}
          className="field resize-none"
          placeholder={listening ? 'Listening' : 'Ask anything'}
          aria-label="Message"
          value={input}
          maxLength={4000}
          onChange={(e) => setInput(e.target.value)}
          onPaste={(e) => {
            const image = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'));
            if (image && loggedIn) {
              e.preventDefault();
              addPhoto(image);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send(input, photo);
            }
          }}
        />
        {SpeechRecognition && (listening || (!input.trim() && !photo)) ? (
          <button type="button" className={`btn btn-circle ${listening ? 'btn-accent' : 'btn-ghost'}`} aria-pressed={listening} aria-label={listening ? 'Stop listening' : 'Speak'} onClick={toggleListening}><Icon name="mic" /></button>
        ) : (
          <button className="btn btn-primary btn-circle" disabled={(!input.trim() && !photo) || busy} aria-label="Send"><Icon name="send" /></button>
        )}
      </form>
    </section>
  );
};

export default Chatbot;
