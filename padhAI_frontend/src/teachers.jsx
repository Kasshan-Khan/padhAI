import { useState } from 'react';
import Icon from './components/Icon';
import Row from './components/Row';
import { PageHeader } from './components/ui';
import { TEACHERS } from './data/teachers';
import { DOMAINS, useSession } from './lib/session';

const Portrait = ({ teacher }) => {
  const [failed, setFailed] = useState(!teacher.image);
  if (failed) {
    return (
      <span className="grid place-items-center w-full h-full bg-sand font-display font-bold text-6xl">
        {teacher.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
      </span>
    );
  }
  return <img src={teacher.image} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="w-full h-full object-cover" />;
};

const Teachers = () => {
  const { domain } = useSession();
  return (
    <>
      <PageHeader title="Teachers">Good people to learn {DOMAINS[domain].label === 'Engineering' ? 'engineering' : DOMAINS[domain].label} from, free on YouTube.</PageHeader>
      <Row label="teachers" title={<h2 className="text-2xl font-bold">{TEACHERS[domain].length} teachers</h2>}>
        {TEACHERS[domain].map((teacher) => {
          const search = teacher.url.includes('/results?');
          return (
            <li key={teacher.name} className="w-[66%] sm:w-64">
              <a href={teacher.url} target="_blank" rel="noopener noreferrer" className="group sheet press block overflow-hidden h-full">
                <span className="block aspect-square overflow-hidden bg-base-300"><Portrait teacher={teacher} /></span>
                <span className="block p-4">
                  <span className="block font-display font-bold text-lg leading-snug">{teacher.name}</span>
                  <span className="block muted">{teacher.tag}</span>
                  <span className="flex items-center gap-1.5 mt-2 font-semibold group-hover:underline underline-offset-4">{search ? 'Find on YouTube' : 'Visit channel'} <Icon name="external" size={15} /></span>
                </span>
              </a>
            </li>
          );
        })}
      </Row>
    </>
  );
};

export default Teachers;
