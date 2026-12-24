import { useState } from 'react';
import { formatDay, formatMinutes } from '../lib/dates';

const LEVELS = ['', 'bg-primary/35 border-primary', 'bg-primary/65 border-primary', 'bg-primary border-primary'];

const levelOf = (d, goal) => {
  if (d.minutes >= goal) return 3;
  if (d.minutes >= goal / 2) return 2;
  return d.minutes || d.questions || d.cards ? 1 : 0;
};

const describe = (d) => {
  const did = [d.minutes && `${formatMinutes(d.minutes)} focus`, d.questions && `${d.questions} questions`, d.cards && 'flashcards'].filter(Boolean);
  return did.join(', ') || 'nothing logged';
};

// Half a year of study as an answer sheet: one column a week, one bubble a day
const StudyGrid = ({ days, goal }) => {
  const [active, setActive] = useState(null);
  const weeks = Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7));
  const studied = days.filter((d) => levelOf(d, goal));
  const latest = days.filter((d) => !d.future).at(-1);
  const shown = active || latest;
  const pick = (e) => {
    const day = e.target.dataset?.day;
    if (day) setActive(days.find((d) => d.day === day));
  };

  return (
    <figure>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-4">
        <h2 className="text-xl font-bold">Your study days</h2>
        <p aria-hidden="true">
          <span className="font-semibold">{shown === latest ? 'Today' : formatDay(shown.day, { weekday: 'short', day: 'numeric', month: 'short' })}</span>{' '}
          <span className="muted">{describe(shown)}</span>
        </p>
      </figcaption>
      {/* On a narrow screen the oldest weeks are cut off on the left */}
      <div className="flex justify-end overflow-hidden p-0.5" aria-hidden="true">
        <div className="flex shrink-0 gap-[3px] sm:gap-1 [--bubble:1.45rem] xl:[--bubble:1.85rem]" onPointerOver={pick} onPointerDown={pick} onPointerLeave={() => setActive(null)}>
          {weeks.map((week, i) => {
            const month = formatDay(week[0].day, { month: 'short' });
            const isNew = i > 0 && month !== formatDay(weeks[i - 1][0].day, { month: 'short' });
            return (
              <div key={week[0].day} className="flex flex-col gap-[3px] sm:gap-1">
                <span className="h-5 w-0 whitespace-nowrap text-sm muted overflow-visible">{isNew ? month : ''}</span>
                {week.map((d) => (
                  <span
                    key={d.day}
                    data-day={d.future ? undefined : d.day}
                    className={`bubble ${d.future ? 'invisible' : LEVELS[levelOf(d, goal)]} ${shown.day === d.day ? 'ring-2 ring-accent' : ''}`}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-4 text-[0.95rem] muted" style={{ '--bubble': '1rem' }} aria-hidden="true">
        {['No study', 'Some study', 'Half your goal', `Goal reached (${formatMinutes(goal)})`].map((label, i) => (
          <span key={label} className="inline-flex items-center gap-2"><span className={`bubble ${LEVELS[i]}`} />{label}</span>
        ))}
      </div>
      <div className="sr-only"><table>
        <caption>Days you studied in the last six months</caption>
        <tbody>{studied.map((d) => <tr key={d.day}><th scope="row">{formatDay(d.day, { day: 'numeric', month: 'long' })}</th><td>{describe(d)}</td></tr>)}</tbody>
      </table></div>
    </figure>
  );
};

export default StudyGrid;
