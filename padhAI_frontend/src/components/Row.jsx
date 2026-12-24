import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

// A row of cards that slides sideways: swipe or drag it, use the arrows, or focus it and press the arrow keys.
// The next card always peeks in at the edge, so it is clear that there is more. Children are <li>s with a width.
const Row = ({ title, label, children }) => {
  const list = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  useEffect(() => {
    const el = list.current;
    const check = () => {
      const start = el.scrollLeft < 8;
      const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 8;
      setEdge((old) => (old.start === start && old.end === end ? old : { start, end }));
    };
    const watch = new ResizeObserver(check); // also runs once at the start
    watch.observe(el);
    el.addEventListener('scroll', check, { passive: true });
    return () => {
      watch.disconnect();
      el.removeEventListener('scroll', check);
    };
  }, []);

  // Dragging with a mouse. Touch screens and trackpads already slide the row by themselves.
  const drag = useRef(null);
  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button === 0) drag.current = { x: e.clientX, left: list.current.scrollLeft, moved: false };
  };
  useEffect(() => {
    const el = list.current;
    const move = (e) => {
      const d = drag.current;
      if (!d) return;
      if (!d.moved && Math.abs(e.clientX - d.x) < 6) return;
      d.moved = true;
      el.classList.add('row-drag');
      el.scrollLeft = d.left - (e.clientX - d.x);
    };
    const up = () => {
      el.classList.remove('row-drag');
      setTimeout(() => { drag.current = null; }); // after the click that follows
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, []);
  // Letting go after a drag must not open the card under the mouse
  const onClickCapture = (e) => {
    if (drag.current?.moved) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const slide = (direction) => list.current.scrollBy({ left: direction * list.current.clientWidth * 0.8 });
  const onKeyDown = (e) => {
    const direction = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!direction || e.target !== list.current) return;
    e.preventDefault();
    slide(direction);
  };
  const arrow = (direction, off, icon, text) => (
    <button type="button" aria-label={`${text} ${label}`} aria-disabled={off} onClick={() => slide(direction)} className="row-arrow"><Icon name={icon} size={20} /></button>
  );

  return (
    <>
      <div className="flex items-end justify-between gap-4 mb-4">
        <div className="min-w-0">{title}</div>
        {!(edge.start && edge.end) && (
          <div className="flex gap-2 shrink-0">
            {arrow(-1, edge.start, 'back', 'Earlier')}
            {arrow(1, edge.end, 'arrow', 'More')}
          </div>
        )}
      </div>
      <ul ref={list} tabIndex={0} aria-label={label} className="row" onKeyDown={onKeyDown} onPointerDown={onPointerDown} onClickCapture={onClickCapture} onDragStart={(e) => e.preventDefault()}>
        {children}
      </ul>
    </>
  );
};

export default Row;
