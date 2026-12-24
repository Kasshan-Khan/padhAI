import { useState } from 'react';
import { useLocation } from 'react-router-dom';

// State that belongs to one visit to a page. Choosing the same page again in the menu
// is a new visit, so a running quiz or review closes and the page starts over.
export const useVisitState = () => {
  const { key } = useLocation();
  const [state, setState] = useState(null);
  const set = (value) => setState(value === null ? null : { visit: key, value });
  return [state?.visit === key ? state.value : null, set];
};
