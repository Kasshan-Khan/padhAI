import wordmark from '../assets/brand/wordmark-light.webp';
import { toggleTheme, useTheme } from '../lib/theme';
import Icon from './Icon';

// The logo in its own colours. At night it is all white, like the original white logo.
export const Wordmark = ({ className = 'h-9' }) => {
  const { isDark } = useTheme();
  return <img src={wordmark} alt="padhAI" width="431" height="144" className={`w-auto ${isDark ? 'brightness-0 invert' : ''} ${className}`} />;
};

export const ThemeButton = ({ className = '' }) => {
  const { isDark } = useTheme();
  return (
    <button type="button" className={`btn btn-ghost btn-circle ${className}`} onClick={toggleTheme} aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}>
      <Icon name={isDark ? 'sun' : 'moon'} />
    </button>
  );
};
