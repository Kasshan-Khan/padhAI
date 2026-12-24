import { useState } from 'react';
import Icon from './components/Icon';
import Row from './components/Row';
import { PageHeader } from './components/ui';
import { LECTURES } from './data/lectures';
import { DOMAINS, useSession } from './lib/session';

const Lecture = ({ lecture }) => {
  const [playing, setPlaying] = useState(false);
  return (
    <li className="sheet overflow-hidden flex flex-col w-[84%] sm:w-[21rem]">
      <div className="relative aspect-video bg-[#1c3a28]">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/videoseries?list=${lecture.list}&autoplay=1`}
            title={lecture.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="absolute inset-0 w-full h-full border-0"
          />
        ) : (
          // The YouTube player is heavy, so it only loads when you press play
          <button type="button" onClick={() => setPlaying(true)} className="group absolute inset-0 w-full h-full" aria-label={`Play ${lecture.title}`}>
            <img src={`https://i.ytimg.com/vi/${lecture.thumb}/mqdefault.jpg`} alt="" className="w-full h-full object-cover" />
            <span className="absolute left-3 bottom-3 grid place-items-center w-12 h-12 rounded-full bg-white text-[#10612d] shadow-md group-hover:scale-110 transition-transform"><Icon name="play" size={22} /></span>
          </button>
        )}
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <h3 className="text-xl font-bold">{lecture.title}</h3>
        <p className="muted mt-0.5">{lecture.author}</p>
        <div className="mt-auto pt-3 flex items-center justify-between">
          <span className="font-semibold text-primary">{lecture.subject}</span>
          <a href={`https://www.youtube.com/playlist?list=${lecture.list}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 underline underline-offset-4">All videos <Icon name="external" size={15} /></a>
        </div>
      </div>
    </li>
  );
};

const Lectures = () => {
  const { domain } = useSession();
  const [subject, setSubject] = useState('All');
  const lectures = LECTURES[domain];
  const subjects = ['All', ...new Set(lectures.map((l) => l.subject))];
  const active = subjects.includes(subject) ? subject : 'All';

  return (
    <>
      <PageHeader title="Lectures">Free YouTube playlists for {DOMAINS[domain].full}. Copy any video link into the Notes maker to get notes.</PageHeader>
      <div className="flex flex-wrap gap-2 mb-6">
        {subjects.map((s) => (
          <button key={s} aria-pressed={active === s} onClick={() => setSubject(s)} className={`btn btn-sm ${active === s ? 'btn-primary' : 'btn-outline'}`}>{s}</button>
        ))}
      </div>
      <Row key={active} label="lectures" title={<h2 className="text-2xl font-bold">{active === 'All' ? 'Every subject' : active}</h2>}>
        {lectures.filter((l) => active === 'All' || l.subject === active).map((l) => <Lecture key={l.list} lecture={l} />)}
      </Row>
    </>
  );
};

export default Lectures;
