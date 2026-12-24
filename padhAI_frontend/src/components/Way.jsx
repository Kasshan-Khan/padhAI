import { Link } from 'react-router-dom';
import { tileStyle } from '../lib/tiles';

// A picture tile. It opens a page, or runs onClick.
const Way = (props) => {
  const { to, onClick, title, text, tone, Art, wide } = props;
  const inside = <><Art /><span className="way-title">{title}</span><span>{text}</span></>;
  const look = { className: `way press ${wide ? 'way-wide' : ''}`, style: tileStyle(tone) };
  return to ? <Link to={to} {...look}>{inside}</Link> : <button type="button" onClick={onClick} {...look}>{inside}</button>;
};

export default Way;
