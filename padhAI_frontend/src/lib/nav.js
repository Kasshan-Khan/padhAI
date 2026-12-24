import { AskArt, CardsArt, ChaptersArt, FormulaArt, LecturesArt, MistakesArt, NotesArt, PractiseArt, PrioritiesArt, ProgressArt, SettingsArt, TasksArt, TeachersArt, TimerArt } from '../components/Art';

// Five places. Learn, Practise and Plan each open a page of picture tiles.
export const NAV = [
  { to: '/dashboard', label: 'Today', icon: 'today' },
  {
    to: '/learn', label: 'Learn', icon: 'chapters',
    items: [
      { to: '/short-notes', label: 'Notes maker', icon: 'notes', tone: 'sage', Art: NotesArt },
      { to: '/formulas', label: 'Formula sheets', icon: 'formula', tone: 'sand', Art: FormulaArt },
      { to: '/space/lectures', label: 'Lectures', icon: 'lectures', tone: 'peach', Art: LecturesArt },
      { to: '/space/teachers', label: 'Teachers', icon: 'teachers', tone: 'clay', Art: TeachersArt },
    ],
  },
  {
    to: '/practise', label: 'Practise', icon: 'edit',
    items: [
      { to: '/space/questions', label: 'Questions', icon: 'practice', tone: 'peach', Art: PractiseArt },
      { to: '/flashcards', label: 'Flashcards', icon: 'cards', tone: 'sand', Art: CardsArt },
      { to: '/mistakes', label: 'Mistake book', icon: 'mistakes', tone: 'sage', Art: MistakesArt },
    ],
  },
  {
    to: '/plan', label: 'Plan', icon: 'tasks',
    items: [
      { to: '/todo', label: 'Tasks', icon: 'tasks', tone: 'sage', Art: TasksArt },
      { to: '/pomodoro', label: 'Focus timer', icon: 'timer', tone: 'peach', Art: TimerArt },
      { to: '/chapters', label: 'Chapters', icon: 'chapters', tone: 'sand', Art: ChaptersArt },
      { to: '/eisenhower', label: 'Priorities', icon: 'matrix', tone: 'clay', Art: PrioritiesArt },
    ],
  },
  { to: '/progress', label: 'Progress', icon: 'progress', tone: 'sage', Art: ProgressArt },
];

// The chat is not a page, so it has a tile but no address
export const ASK = { label: 'Ask a doubt', tone: 'clay', Art: AskArt };
export const openChat = () => window.dispatchEvent(new CustomEvent('padhai:chat'));

export const sectionOf = (path) => NAV.find((s) => s.to === path || s.items?.some((item) => item.to === path));

export const ALL_LINKS = [
  ...NAV.flatMap((section) => section.items || [section]),
  { to: '/settings', label: 'Settings', icon: 'settings', tone: 'sand', Art: SettingsArt },
];

export const pageAt = (path) => ALL_LINKS.find((link) => link.to === path);
