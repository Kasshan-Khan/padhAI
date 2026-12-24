import { PHOTOS } from '../lib/photos';

// Photos only set the mood, the words next to them say everything, so screen readers skip them
const Photo = ({ name, className = '' }) => (
  <img src={PHOTOS[name].src} alt="" loading="lazy" decoding="async" draggable="false" className={`photo ${className}`} />
);

export default Photo;
