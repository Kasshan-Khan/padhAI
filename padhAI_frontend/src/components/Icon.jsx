const PATHS = {
  today: 'M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-5h4v5',
  progress: 'M4 20h16M6.5 20v-6M12 20V5M17.500 20v-9.500',
  practice: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  notes: 'M6 3h9l4 4v14H6zM14.5 3v4.5H19M9 12h7M9 16h5',
  cards: 'M8 7h12v13H8zM5 17H4V4h12v1',
  tasks: 'M4 6.5 5.5 8 8 5M4 13l1.5 1.5L8 11.500M11 7h9M11 13.500h9M4.500 19.500h3M11 19.500h9',
  timer: 'M12 8v5l3 2M9.500 2.500h5M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z',
  matrix: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  lectures: 'M3 5h18v13H3zM10 8.500v6l5-3zM8 21h8',
  teachers: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.500 2.500-6 6-6s6 2.500 6 6M16 4.500a3.500 3.500 0 0 1 0 6M17.500 14.500c2.200.800 3.500 2.900 3.500 5.500',
  mistakes: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M10 7.500l4 4M14 7.500l-4 4',
  formula: 'M17.5 5.500V4H6.500l6 8-6 8h11v-1.500',
  chapters: 'M12 6.500C10 5 7 4.500 3.500 4.500v13.500C7 18 10 18.500 12 20c2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500zM12 6.500V20',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.500v2M12 19.500v2M4.500 12h-2M21.500 12h-2M6.500 6.500 5 5M19 19l-1.500-1.500M17.500 6.500 19 5M5 19l1.500-1.500',
  moon: 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12.500 10 17.500 19 7',
  trash: 'M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13M10 11v5M14 11v5',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  play: 'M8 5v14l11-7z',
  pause: 'M8 5v14M16 5v14',
  skip: 'M6 5v14l9-7zM18 5v14',
  reset: 'M4 12a8 8 0 1 0 2.500-5.800M4 4v5h5',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16.500 16.500 21 21',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  download: 'M12 4v11M7 11l5 5 5-5M4 20h16',
  upload: 'M12 16V5M7 9l5-5 5 5M4 20h16',
  print: 'M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z',
  chat: 'M5 4.5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l-5 4v-4H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM8 9.5h8M8 12.5h5',
  spark: 'M12 3l1.900 5.600L19.500 10.500l-5.600 1.900L12 18l-1.900-5.600L4.500 10.500l5.600-1.900zM19 16v4M17 18h4',
  menu: 'M4 7h16M4 12h16M4 17h16',
  logout: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
  external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  flame: 'M12 21c-3.900 0-6.500-2.600-6.500-6.200 0-4.300 4-5.800 4.500-11.300 3.500 1.500 5 4.500 4.800 7 .900-.400 1.500-1.300 1.700-2.300 1.300 1.800 2 4 2 6.300C18.500 18.400 15.900 21 12 21z',
  mic: 'M12 14.500a3 3 0 0 0 3-3v-5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zM6 11.500a6 6 0 0 0 12 0M12 17.500V21',
  camera: 'M4 8h3.500l1.500-2.500h6L16.500 8H20v11H4zM12 16.500a3.300 3.300 0 1 0 0-6.600 3.300 3.300 0 0 0 0 6.600z',
  volume: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11',
  mute: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5',
  send: 'M4 12 20 4l-4 16-4.500-6.500z',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4',
  flag: 'M6 21V4h11l-2 4 2 4H6',
  eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  chevron: 'M6 9l6 6 6-6',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
};

const FILLED = new Set(['play']);

const Icon = ({ name, size = 20, className = '', strokeWidth = 1.9 }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill={FILLED.has(name) ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    <path d={PATHS[name]} />
  </svg>
);

export default Icon;
