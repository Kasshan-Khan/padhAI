import { Fragment } from 'react';
import { softenLatex } from '../lib/latex';
import { mathText } from '../lib/mathText';

// A small Markdown renderer for AI answers. It builds React elements, never HTML
// strings, so nothing in a generated answer can inject markup into the page.
const INLINE = /(`[^`]+`)|(\*\*[^*]+(?:\*(?!\*)[^*]+)*\*\*)|(\[[^\]]+\]\(https?:\/\/[^\s)]+\))|((?<![*\w])\*[^*\s][^*]*\*(?![*\w]))/g;

const inline = (text) => {
  const out = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > last) out.push(...mathText(text.slice(last, match.index), last));
    const [token, code, bold, link] = match;
    const key = match.index;
    if (code) out.push(<code key={key}>{token.slice(1, -1)}</code>);
    else if (bold) out.push(<strong key={key}>{inline(token.slice(2, -2))}</strong>);
    else if (link) {
      const [, label, href] = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      out.push(<a key={key} href={href} target="_blank" rel="noopener noreferrer">{label}</a>);
    } else out.push(<em key={key}>{inline(token.slice(1, -1))}</em>);
    last = match.index + token.length;
  }
  if (last < text.length) out.push(...mathText(text.slice(last), last));
  return out;
};

const ITEM = /^(\s*)([-*+•]|\d+[.)])\s+(.*)$/;
const cells = (row) => row.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

const buildList = (lines, start) => {
  const [, indent, marker] = lines[start].match(ITEM);
  const depth = indent.length;
  const ordered = /\d/.test(marker);
  const items = [];
  let i = start;
  while (i < lines.length) {
    const match = lines[i].match(ITEM);
    if (!match) {
      // An indented line continues the item above; a blank line may sit between items
      if (items.length && /^\s+\S/.test(lines[i])) {
        items[items.length - 1].text += ` ${lines[i].trim()}`;
        i += 1;
        continue;
      }
      if (!lines[i].trim() && ITEM.test(lines[i + 1] || '') && lines[i + 1].match(ITEM)[1].length >= depth) {
        i += 1;
        continue;
      }
      break;
    }
    if (match[1].length > depth && items.length) {
      const child = buildList(lines, i);
      items[items.length - 1].children.push(child.node);
      i = child.next;
      continue;
    }
    if (match[1].length < depth || /\d/.test(match[2]) !== ordered) break;
    items.push({ text: match[3], children: [], value: ordered ? parseInt(match[2], 10) : undefined });
    i += 1;
  }
  const Tag = ordered ? 'ol' : 'ul';
  const node = (
    <Tag key={`l${start}`} start={ordered ? items[0]?.value : undefined}>
      {items.map((item, index) => (
        <li key={index}>
          {inline(item.text)}
          {item.children.map((child, c) => <Fragment key={c}>{child}</Fragment>)}
        </li>
      ))}
    </Tag>
  );
  return { node, next: Math.max(i, start + 1) };
};

const parse = (source) => {
  const lines = source.replace(/\r/g, '').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
    } else if (/^\s*```/.test(line)) {
      const code = [];
      i += 1;
      while (i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i++]);
      i += 1;
      blocks.push(<pre key={i}><code>{code.join('\n')}</code></pre>);
    } else if (/^#{1,6}\s/.test(line)) {
      const [, hashes, text] = line.match(/^(#{1,6})\s+(.*)$/) || [null, '#', ''];
      const Tag = `h${Math.min(4, Math.max(2, hashes.length))}`;
      blocks.push(<Tag key={i}>{inline(text.replace(/\s#+$/, ''))}</Tag>);
      i += 1;
    } else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      blocks.push(<hr key={i} />);
      i += 1;
    } else if (/^\s*>/.test(line)) {
      const quote = [];
      const at = i;
      while (i < lines.length && /^\s*>/.test(lines[i])) quote.push(lines[i++].replace(/^\s*>\s?/, ''));
      blocks.push(<blockquote key={at}>{parse(quote.join('\n'))}</blockquote>);
    } else if (line.includes('|') && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/.test(lines[i + 1] || '')) {
      const head = cells(line);
      const at = i;
      const rows = [];
      i += 2;
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) rows.push(cells(lines[i++]));
      blocks.push(
        <div className="table-wrap" key={at}>
          <table>
            <thead><tr>{head.map((c, n) => <th key={n}>{inline(c)}</th>)}</tr></thead>
            <tbody>{rows.map((row, r) => <tr key={r}>{head.map((_, n) => <td key={n}>{inline(row[n] || '')}</td>)}</tr>)}</tbody>
          </table>
        </div>
      );
    } else if (ITEM.test(line)) {
      const { node, next } = buildList(lines, i);
      blocks.push(node);
      i = next;
    } else {
      const text = [];
      const at = i;
      do text.push(lines[i++].trim());
      while (i < lines.length && lines[i].trim() && !/^\s*(#{1,6}\s|>|```)/.test(lines[i]) && !ITEM.test(lines[i]));
      blocks.push(<p key={at}>{inline(text.join(' '))}</p>);
    }
  }
  return blocks;
};

const Markdown = ({ children, className = '' }) => <div className={`md ${className}`}>{parse(softenLatex(children || ''))}</div>;

export default Markdown;
