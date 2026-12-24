import { softenLatex } from './latex';

// Turns x_{n} and e^{x} into real subscripts and superscripts; everything else stays text
const SCRIPT = /([_^])\{([^{}]+)\}/g;

export const mathText = (source = '', offset = 0) => {
  const text = softenLatex(source);
  const out = [];
  let last = 0;
  for (const match of text.matchAll(SCRIPT)) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const Tag = match[1] === '_' ? 'sub' : 'sup';
    out.push(<Tag key={`m${offset + match.index}`}>{match[2]}</Tag>);
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
};
