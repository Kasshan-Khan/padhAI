// The four paper colours, plus the logo's green for the one tile that should stand out
const SUBJECT_TONES = {
  PHYSICS: 'peach', CHEMISTRY: 'sand', MATHS: 'clay', BIOLOGY: 'sage',
  DSA: 'peach', ENG_MATHS: 'clay', WEB_DEV: 'sand', MIXED: 'green',
};

export const tileStyle = (tone) => (tone === 'green'
  ? { '--c': 'oklch(var(--p))', '--t': 'oklch(var(--pc))' }
  : { '--c': `var(--${tone})`, '--t': 'var(--ink)' });

export const subjectStyle = (subject) => tileStyle(SUBJECT_TONES[subject]);
