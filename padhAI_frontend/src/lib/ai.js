import { api } from './api';
import { DEFAULT_SETTINGS } from './progress';
import { getStore } from './store';

export const LANGUAGES = [
  { value: 'english', label: 'English' },
  { value: 'hinglish', label: 'Hinglish' },
  { value: 'hindi', label: 'हिन्दी' },
];

export const aiLanguage = () => getStore('settings', DEFAULT_SETTINGS).language || 'english';

// Every request that writes something for the student goes out with their language
export const askAi = (path, body) => api(path, { ...body, language: aiLanguage() });
