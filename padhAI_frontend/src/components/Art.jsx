// The app's drawings. Their colours are set in tailwind.config.js, so they change at night.

const Tree = ({ x, y, s = 1, tone = 'var(--hill-4)' }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-1.6" y="-8" width="3.2" height="10" fill="var(--trunk)" />
    <path d="M0 -44 C 9 -32 13 -20 11 -12 C 9 -6 -9 -6 -11 -12 C -13 -20 -9 -32 0 -44Z" fill={tone} />
  </g>
);

const curve = ([ax, ay], [bx, by], [cx, cy], t) => [
  (1 - t) ** 2 * ax + 2 * (1 - t) * t * bx + t * t * cx,
  (1 - t) ** 2 * ay + 2 * (1 - t) * t * by + t * t * cy,
];

// The sun climbs its dotted line as progress grows. At the ring, the goal is reached.
// Without a goal it is only a picture, so there is no line.
const Climb = ({ points, progress, size, label, goal, small }) => {
  const [a, b, c] = points;
  // Even at zero the sun has cleared the hills, so it and its label can be seen
  const t = 0.22 + 0.78 * progress;
  const [x, y] = curve(a, b, c, t);
  const under = t > 0.7;
  const labelAt = under ? [Math.min(x, small ? 292 : 1040), y + size * 2.9] : small ? [Math.max(x, 72), y - size * 1.6] : [x + size * 1.75, y + size * 0.2];
  return (
    <>
      {goal && (
        <g fill="none" stroke="var(--dots)" strokeWidth="3" strokeLinecap="round">
          <path d={`M${a} Q${b} ${c}`} strokeDasharray="0.1 11" />
          <circle cx={c[0]} cy={c[1]} r={size * 0.34} />
        </g>
      )}
      <g className="sun" style={{ '--from-x': `${a[0] - x}px`, '--from-y': `${a[1] - y}px` }}>
        <circle cx={x} cy={y} r={size * 2.1} fill="var(--sun)" opacity="0.16" />
        <circle cx={x} cy={y} r={size * 1.5} fill="var(--sun)" opacity="0.22" />
        <circle cx={x} cy={y} r={size} fill="var(--sun)" />
      </g>
      <text x={labelAt[0]} y={labelAt[1]} textAnchor={small || under ? 'middle' : 'start'} className="sun-label">{label}</text>
      {/* Once the sun is close to the ring, its own label says enough */}
      {goal && t < 0.75 && <text x={c[0] + (small ? 12 : 0)} y={c[1] + size * (small ? 1.5 : 1.2)} textAnchor={small ? 'end' : 'middle'} className="goal-label">{goal}</text>}
    </>
  );
};

// rise: the sun is only just showing behind the hills, for tall narrow panels
export const Hills = ({ progress, label, goal, rise }) => (
  <svg className="hills" viewBox="0 0 1120 380" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    <g fill="var(--cloud)">
      <path d="M560 74h148a13 13 0 0 0 0-26h-22a22 22 0 0 0-42-7 17 17 0 0 0-29 7h-55a13 13 0 0 0 0 26z" />
    </g>
    <Climb points={rise ? [[1000, 280], [1000, 210], [1000, 172]] : [[610, 292], [690, 90], [1010, 66]]} progress={rise ? 1 : progress} size={34} label={label} goal={goal} />
    <path d="M0 332 C140 308 260 324 400 296 S640 218 780 236 S1000 168 1120 192 V380 H0Z" fill="var(--hill-1)" />
    <Tree x={846} y={226} s={0.62} tone="var(--hill-2)" /><Tree x={866} y={222} s={0.8} tone="var(--hill-2)" /><Tree x={1066} y={184} s={0.7} tone="var(--hill-2)" />
    <path d="M0 350 C180 326 330 344 500 320 S800 252 930 274 S1060 264 1120 242 V380 H0Z" fill="var(--hill-2)" />
    <path d="M858 380 C842 352 930 346 916 324 C906 308 866 306 880 290 C888 281 912 280 924 274 L934 274 C920 283 902 286 898 294 C892 306 944 310 946 330 C948 350 900 356 916 380Z" fill="var(--road)" />
    <Tree x={738} y={278} s={0.95} tone="var(--hill-3)" /><Tree x={764} y={272} s={1.2} tone="var(--hill-3)" /><Tree x={1010} y={274} s={1} tone="var(--hill-3)" />
    <path d="M0 368 C220 350 420 364 620 342 S760 318 846 334 C858 350 840 366 862 380 H0Z" fill="var(--hill-3)" />
    <path d="M1120 306 C1050 306 1000 322 942 340 C920 352 904 362 914 380 H1120Z" fill="var(--hill-3)" />
    <Tree x={640} y={346} s={1.3} /><Tree x={676} y={340} s={1.7} /><Tree x={1052} y={326} s={1.8} /><Tree x={1086} y={322} s={1.35} />
    {!rise && <g fill="none" stroke="var(--bird)" strokeWidth="2.4" strokeLinecap="round"><path d="M796 60q7-8 13 0q7-8 13 0" /><path d="M836 82q5-6 9 0q5-6 9 0" /></g>}
  </svg>
);

export const HillsSmall = ({ progress, label, goal, rise }) => (
  <svg className="hills-small" viewBox="0 0 360 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <Climb points={rise ? [[210, 150], [210, 125], [210, 100]] : [[46, 150], [110, 40], [318, 32]]} progress={rise ? 1 : progress} size={19} label={label} goal={goal} small />
    <path d="M0 146 C60 128 110 140 170 124 S290 92 360 108 V190 H0Z" fill="var(--hill-1)" />
    <Tree x={262} y={108} s={0.5} tone="var(--hill-2)" /><Tree x={276} y={106} s={0.66} tone="var(--hill-2)" />
    <path d="M0 162 C80 146 150 160 230 140 S330 138 360 130 V190 H0Z" fill="var(--hill-2)" />
    <path d="M206 190 C200 170 244 168 236 154 C232 146 222 146 232 139 L240 138 C236 146 254 150 254 160 C254 174 222 174 232 190Z" fill="var(--road)" />
    <path d="M0 176 C60 164 140 172 204 162 C210 172 202 180 210 190 H0Z" fill="var(--hill-3)" />
    <path d="M360 156 C320 158 290 166 250 172 C236 178 226 182 232 190 H360Z" fill="var(--hill-3)" />
    <Tree x={40} y={172} s={0.95} /><Tree x={60} y={170} s={1.2} /><Tree x={316} y={166} s={1.15} />
  </svg>
);

// Small drawings in one style: flat paper shapes, the logo's green, one warm colour
export const NotesArt = () => (
  <svg viewBox="0 0 200 120" aria-hidden="true">
    <rect x="28" y="34" width="84" height="58" rx="9" fill="var(--art-dark)" />
    <circle cx="70" cy="63" r="16" fill="var(--art-paper)" /><path d="M65 54.5v17l14-8.5z" fill="var(--art-warm)" />
    <g transform="rotate(5 136 62)">
      <rect x="98" y="16" width="72" height="92" rx="7" fill="var(--art-paper)" />
      <rect x="108" y="28" width="36" height="7" rx="3.5" fill="var(--art-dark)" />
      <rect x="108" y="44" width="52" height="4" rx="2" fill="var(--art-line)" /><rect x="108" y="54" width="46" height="4" rx="2" fill="var(--art-line)" />
      <rect x="106" y="64" width="54" height="11" rx="3" fill="var(--art-glow)" /><rect x="108" y="67.5" width="44" height="4" rx="2" fill="var(--art-dark)" />
      <rect x="108" y="82" width="52" height="4" rx="2" fill="var(--art-line)" /><rect x="108" y="92" width="30" height="4" rx="2" fill="var(--art-line)" />
    </g>
  </svg>
);

export const PracticeArt = () => (
  <svg viewBox="0 0 200 120" aria-hidden="true">
    <rect x="34" y="14" width="112" height="94" rx="9" fill="var(--art-paper)" />
    <rect x="46" y="26" width="70" height="6" rx="3" fill="var(--art-dark)" />
    {[42, 63, 84].map((y, i) => (
      <g key={y}>
        <rect x="46" y={y} width="88" height="16" rx="8" fill={i === 1 ? 'var(--art-green)' : 'var(--art-soft)'} />
        <circle cx="55" cy={y + 8} r="4.5" fill={i === 1 ? 'var(--art-paper)' : 'var(--art-line)'} />
        <rect x="65" y={y + 6} width={[42, 52, 34][i]} height="4" rx="2" fill={i === 1 ? 'var(--art-paper)' : 'var(--art-line)'} />
      </g>
    ))}
    <g transform="rotate(38 158 66)">
      <rect x="151" y="24" width="14" height="58" fill="var(--art-warm)" /><rect x="151" y="16" width="14" height="10" rx="3" fill="var(--art-dark)" />
      <path d="M151 82h14l-7 16z" fill="var(--art-paper)" /><path d="M155.5 92.3h5l-2.5 5.7z" fill="var(--art-dark)" />
    </g>
  </svg>
);

export const CardsArt = () => (
  <svg viewBox="0 0 200 120" aria-hidden="true">
    <rect x="58" y="24" width="86" height="62" rx="9" fill="var(--art-green)" transform="rotate(-14 101 55)" />
    <rect x="60" y="28" width="86" height="62" rx="9" fill="var(--art-warm)" transform="rotate(-3 103 59)" />
    <g transform="rotate(8 108 66)">
      <rect x="64" y="35" width="88" height="64" rx="9" fill="var(--art-paper)" />
      <text x="108" y="75" textAnchor="middle" className="art-text" fontSize="21">F = ma</text>
    </g>
  </svg>
);

export const AskArt = () => (
  <svg viewBox="0 0 200 120" aria-hidden="true">
    <rect x="36" y="42" width="76" height="60" rx="11" fill="var(--art-dark)" /><rect x="56" y="33" width="34" height="16" rx="6" fill="var(--art-dark)" />
    <circle cx="74" cy="72" r="20" fill="var(--art-paper)" /><circle cx="74" cy="72" r="13" fill="var(--art-green)" /><circle cx="69.5" cy="67" r="4" fill="var(--art-paper)" />
    <path d="M118 14h42a13 13 0 0 1 13 13v26a13 13 0 0 1-13 13h-22l-15 14V66h-5a13 13 0 0 1-13-13V27a13 13 0 0 1 13-13z" fill="var(--art-paper)" />
    <path d="M131 34a8.5 8.5 0 1 1 11.5 8c-2.5 1-3.5 2.6-3.5 5.5" fill="none" stroke="var(--art-warm)" strokeWidth="5" strokeLinecap="round" /><circle cx="139" cy="56" r="3" fill="var(--art-warm)" />
  </svg>
);

export const FormulaArt = () => (
  <svg viewBox="0 0 200 120" aria-hidden="true">
    <path d="M118 104V34l62 70z" fill="var(--art-warm)" /><path d="M131 92V66l23 26z" fill="var(--art-paper)" opacity="0.55" />
    <g transform="rotate(-5 84 60)">
      <rect x="36" y="14" width="96" height="92" rx="8" fill="var(--art-paper)" />
      <text x="48" y="42" className="art-text" fontSize="17">v = u + at</text>
      <rect x="44" y="52" width="80" height="22" rx="6" fill="var(--art-glow)" />
      <text x="48" y="68" className="art-text" fontSize="17">E = mc²</text>
      <text x="48" y="94" className="art-text" fontSize="17">pV = nRT</text>
    </g>
  </svg>
);

export const LecturesArt = () => (
  <svg viewBox="0 0 200 120" aria-hidden="true">
    <rect x="32" y="14" width="136" height="80" rx="10" fill="var(--art-dark)" /><rect x="40" y="22" width="120" height="58" rx="5" fill="var(--art-green)" />
    <path d="M40 80V62c22-12 40 4 62-6s36-14 58-6v30z" fill="var(--art-dark)" opacity="0.35" />
    <circle cx="100" cy="50" r="18" fill="var(--art-paper)" /><path d="M94.5 40v20l16.5-10z" fill="var(--art-warm)" />
    <rect x="42" y="85.5" width="116" height="4" rx="2" fill="var(--art-paper)" opacity="0.4" /><rect x="42" y="85.5" width="52" height="4" rx="2" fill="var(--art-warm)" />
    <path d="M88 94h24l5 14H83z" fill="var(--art-dark)" /><rect x="70" y="105" width="60" height="5" rx="2.5" fill="var(--art-dark)" />
  </svg>
);

export const TeachersArt = () => (
  <svg viewBox="0 0 200 120" aria-hidden="true">
    <rect x="66" y="12" width="110" height="74" rx="8" fill="var(--art-warm)" /><rect x="72" y="18" width="98" height="62" rx="4" fill="var(--art-dark)" />
    <g fill="none" stroke="var(--art-paper)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M112 66V34M106 66h48" /><path d="M112 62c14-1 20-8 34-26" stroke="var(--art-glow)" /></g>
    <path d="M24 110c0-24 10-36 28-36s28 12 28 36z" fill="var(--art-green)" /><path d="M44 74l8 11 8-11z" fill="var(--art-paper)" />
    <rect x="46" y="62" width="12" height="15" rx="5" fill="var(--art-skin)" /><circle cx="52" cy="52" r="15" fill="var(--art-skin)" />
    <path d="M36.5 53c-3-14 5-22 16-22s19 8 15 22c-2-7-6-10-10-11-6 3-15 2-18 4-2 2-2 4-3 7z" fill="var(--art-dark)" />
    <path d="M72 88l22-22" stroke="var(--art-green)" strokeWidth="10" strokeLinecap="round" /><circle cx="96" cy="64" r="5.5" fill="var(--art-skin)" />
  </svg>
);

export const MistakesArt = () => (
  <svg viewBox="0 0 200 120" aria-hidden="true">
    <rect x="50" y="14" width="86" height="94" rx="9" fill="var(--art-dark)" /><rect x="60" y="14" width="80" height="94" rx="6" fill="var(--art-paper)" />
    <g stroke="var(--art-line)" strokeWidth="4" strokeLinecap="round"><path d="M92 36h36M92 62h36M92 88h24" /></g>
    <path d="M70 30l11 11M81 30l-11 11" stroke="var(--art-warm)" strokeWidth="5" strokeLinecap="round" />
    <g fill="none" stroke="var(--art-green)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><path d="M69 62l5 6 9-11" /><path d="M69 88l5 6 9-11" /></g>
    <g transform="rotate(-24 154 88)"><rect x="132" y="77" width="44" height="21" rx="6" fill="var(--art-warm)" /><rect x="132" y="77" width="18" height="21" rx="6" fill="var(--art-glow)" /></g>
  </svg>
);

export const ChaptersArt = () => (
  <svg viewBox="0 0 200 120" aria-hidden="true">
    <rect x="38" y="84" width="124" height="24" rx="6" fill="var(--art-dark)" /><path d="M54 89h108v14H54z" fill="var(--art-paper)" />
    <rect x="50" y="59" width="112" height="24" rx="6" fill="var(--art-warm)" /><path d="M50 64h96v14H50z" fill="var(--art-paper)" />
    <rect x="44" y="34" width="100" height="24" rx="6" fill="var(--art-green)" /><path d="M58 39h86v14H58z" fill="var(--art-paper)" />
    <g stroke="var(--art-line)" strokeWidth="2"><path d="M60 94h100M60 98.5h100M54 69h90M54 73.5h90M64 44h78M64 48.5h78" /></g>
    <path d="M112 34h14v32l-7-6-7 6z" fill="var(--art-glow)" />
    <path d="M78 34c0-12 6-18 14-20 0 10-4 17-14 20zM78 34c-1-9-6-14-13-15 1 8 5 13 13 15z" fill="var(--art-green)" />
  </svg>
);

export const TasksArt = () => (
  <svg viewBox="0 0 200 120" aria-hidden="true">
    <rect x="52" y="18" width="96" height="92" rx="10" fill="var(--art-green)" /><rect x="60" y="28" width="80" height="74" rx="5" fill="var(--art-paper)" />
    <rect x="80" y="10" width="40" height="18" rx="6" fill="var(--art-dark)" />
    {[39, 59, 79].map((y, i) => (
      <g key={y}>
        <rect x="69" y={y} width="14" height="14" rx="4" fill={i < 2 ? 'var(--art-warm)' : 'var(--art-soft)'} stroke={i < 2 ? 'none' : 'var(--art-line)'} strokeWidth="2" />
        {i < 2 && <path d={`M72.5 ${y + 7}l2.7 3 4.5-5.5`} fill="none" stroke="var(--art-paper)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
        <rect x="91" y={y + 5} width={[38, 30, 36][i]} height="4" rx="2" fill={i < 2 ? 'var(--art-line)' : 'var(--art-dark)'} />
      </g>
    ))}
  </svg>
);

export const TimerArt = () => (
  <svg viewBox="0 0 200 120" aria-hidden="true">
    <rect x="92" y="6" width="16" height="14" rx="4" fill="var(--art-dark)" /><path d="M136 25l9 9" stroke="var(--art-dark)" strokeWidth="8" strokeLinecap="round" />
    <circle cx="100" cy="65" r="47" fill="var(--art-dark)" /><circle cx="100" cy="65" r="38" fill="var(--art-paper)" />
    <path d="M100 65V33a32 32 0 0 1 22.6 54.6z" fill="var(--art-warm)" />
    <g stroke="var(--art-line)" strokeWidth="3" strokeLinecap="round"><path d="M68 65h4M100 97v-4" /></g>
    <path d="M100 65V42" stroke="var(--art-dark)" strokeWidth="5" strokeLinecap="round" /><circle cx="100" cy="65" r="5" fill="var(--art-dark)" />
  </svg>
);

export const PrioritiesArt = () => (
  <svg viewBox="0 0 200 120" aria-hidden="true">
    <rect x="50" y="12" width="46" height="46" rx="9" fill="var(--art-warm)" /><rect x="102" y="12" width="46" height="46" rx="9" fill="var(--art-green)" />
    <rect x="50" y="64" width="46" height="46" rx="9" fill="var(--art-paper)" /><rect x="102" y="64" width="46" height="46" rx="9" fill="var(--art-paper)" />
    <path d="M66 47V23M66 24h18l-5 6.5 5 6.5H66" fill="none" stroke="var(--art-paper)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    <g stroke="var(--art-paper)" strokeWidth="4" strokeLinecap="round"><path d="M113 28h24M113 40h15" /></g>
    <g stroke="var(--art-line)" strokeWidth="4" strokeLinecap="round"><path d="M61 80h24M61 92h15M113 80h24M113 92h15" /></g>
  </svg>
);

export const ProgressArt = () => (
  <svg viewBox="0 0 200 120" aria-hidden="true">
    <rect x="42" y="78" width="22" height="30" rx="5" fill="var(--art-paper)" /><rect x="72" y="64" width="22" height="44" rx="5" fill="var(--art-green)" />
    <rect x="102" y="48" width="22" height="60" rx="5" fill="var(--art-paper)" /><rect x="132" y="34" width="22" height="74" rx="5" fill="var(--art-green)" />
    <path d="M48 58C74 54 104 38 134 14" fill="none" stroke="var(--art-dark)" strokeWidth="4" strokeLinecap="round" strokeDasharray="0.1 9" /><circle cx="146" cy="14" r="9" fill="var(--art-warm)" />
  </svg>
);

export const SettingsArt = () => (
  <svg viewBox="0 0 200 120" aria-hidden="true">
    <rect x="46" y="16" width="108" height="88" rx="10" fill="var(--art-paper)" />
    {[[38, 122, 'var(--art-warm)'], [60, 82, 'var(--art-green)'], [82, 108, 'var(--art-dark)']].map(([y, x, colour]) => (
      <g key={y}><path d={`M62 ${y}h76`} stroke="var(--art-line)" strokeWidth="5" strokeLinecap="round" /><circle cx={x} cy={y} r="8" fill={colour} /></g>
    ))}
  </svg>
);
