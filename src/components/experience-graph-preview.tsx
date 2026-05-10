const CX = 180;
const CY = 200;
const NR = 37;

const NODES = [
  { id: 'hike',    label: ['Hike'],             date: 'May 4',  x: 180, y: 78,  amber: false },
  { id: 'jazz',    label: ['Jazz', 'Night'],    date: 'May 10', x: 308, y: 148, amber: true  },
  { id: 'dinner',  label: ['Dinner'],           date: 'Apr 27', x: 52,  y: 182, amber: false },
  { id: 'museum',  label: ['Museum', 'Visit'],  date: 'Apr 15', x: 70,  y: 308, amber: false },
  { id: 'coffee',  label: ['Coffee', 'Meetup'], date: 'May 8',  x: 290, y: 308, amber: false },
];

function HikeIcon({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g transform={`translate(${cx},${cy})`} fill="none" stroke="#a0c4ff" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
      <polyline points="-10,8 0,-9 10,8" />
      <polyline points="2,8 8,-1 14,8" />
    </g>
  );
}

function JazzIcon({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g transform={`translate(${cx},${cy})`} fill="#f5c87a" stroke="none">
      <rect x="-1.5" y="-11" width="3" height="16" rx="1.5" />
      <rect x="-1.5" y="-11" width="9" height="2.5" rx="1.2" />
      <ellipse cx="-3.5" cy="6" rx="4.5" ry="3" transform="rotate(-15,-3.5,6)" />
    </g>
  );
}

function DinnerIcon({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g transform={`translate(${cx},${cy})`} fill="none" stroke="#a0c4ff" strokeWidth="1.5" strokeLinecap="round">
      <line x1="-6" y1="-9" x2="-6" y2="9" />
      <line x1="-9" y1="-9" x2="-9" y2="-4" />
      <line x1="-3" y1="-9" x2="-3" y2="-4" />
      <path d="M-9,-4 Q-6,-2 -3,-4" />
      <line x1="5" y1="-9" x2="7" y2="9" />
    </g>
  );
}

function MuseumIcon({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g transform={`translate(${cx},${cy})`} fill="none" stroke="#a0c4ff" strokeWidth="1.4" strokeLinecap="round">
      <line x1="-9" y1="8" x2="-9" y2="-1" />
      <line x1="-4.5" y1="8" x2="-4.5" y2="-1" />
      <line x1="0" y1="8" x2="0" y2="-1" />
      <line x1="4.5" y1="8" x2="4.5" y2="-1" />
      <line x1="9" y1="8" x2="9" y2="-1" />
      <line x1="-10" y1="-1" x2="10" y2="-1" />
      <polyline points="-10,-3 0,-10 10,-3" />
      <line x1="-10" y1="8" x2="10" y2="8" />
    </g>
  );
}

function CoffeeIcon({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g transform={`translate(${cx},${cy})`} fill="none" stroke="#a0c4ff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <rect x="-7" y="0" width="14" height="9" rx="1.5" />
      <path d="M7,2 C10,2 11,0 11,-2 C11,-4 10,-5 7,-5 L7,2" />
      <path d="M-5,-5 C-5,-8 -3,-10 -3,-8" />
      <path d="M0,-5 C0,-8 2,-10 2,-8" />
    </g>
  );
}

function NodeIcon({ id, x, y }: { id: string; x: number; y: number }) {
  switch (id) {
    case 'hike':   return <HikeIcon   cx={x} cy={y - 8} />;
    case 'jazz':   return <JazzIcon   cx={x} cy={y - 8} />;
    case 'dinner': return <DinnerIcon cx={x} cy={y - 8} />;
    case 'museum': return <MuseumIcon cx={x} cy={y - 8} />;
    case 'coffee': return <CoffeeIcon cx={x} cy={y - 8} />;
    default:       return null;
  }
}

export function ExperienceGraphPreview() {
  return (
    <svg
      viewBox="0 0 360 390"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: '100%', height: 'auto', display: 'block' }}
      aria-label="Experience graph"
    >
      <defs>
        <radialGradient id="eg-bg" cx="50%" cy="52%" r="72%">
          <stop offset="0%"   stopColor="#14103a" />
          <stop offset="55%"  stopColor="#0a0720" />
          <stop offset="100%" stopColor="#040310" />
        </radialGradient>

        <radialGradient id="eg-orb" cx="38%" cy="32%" r="68%">
          <stop offset="0%"   stopColor="#d09fff" />
          <stop offset="30%"  stopColor="#9b45ff" />
          <stop offset="65%"  stopColor="#6020c8" />
          <stop offset="100%" stopColor="#2c0a5e" />
        </radialGradient>

        <radialGradient id="eg-orb-halo" cx="50%" cy="50%" r="50%">
          <stop offset="30%"  stopColor="transparent" />
          <stop offset="65%"  stopColor="#7c3aed" stopOpacity="0.25" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>

        <radialGradient id="eg-node" cx="35%" cy="28%" r="80%">
          <stop offset="0%"   stopColor="#201860" />
          <stop offset="100%" stopColor="#0d0930" />
        </radialGradient>

        <radialGradient id="eg-node-jazz" cx="35%" cy="28%" r="80%">
          <stop offset="0%"   stopColor="#2e1a4a" />
          <stop offset="100%" stopColor="#130820" />
        </radialGradient>

        <filter id="eg-orb-glow" x="-90%" y="-90%" width="280%" height="280%">
          <feGaussianBlur stdDeviation="22" result="b" />
          <feComposite in="SourceGraphic" in2="b" operator="over" />
        </filter>

        <filter id="eg-node-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="7" result="b" />
          <feComposite in="SourceGraphic" in2="b" operator="over" />
        </filter>

        <filter id="eg-jazz-glow" x="-55%" y="-55%" width="210%" height="210%">
          <feGaussianBlur stdDeviation="10" result="b" />
          <feComposite in="SourceGraphic" in2="b" operator="over" />
        </filter>

        <filter id="eg-ambient" x="-120%" y="-120%" width="340%" height="340%">
          <feGaussianBlur stdDeviation="40" />
        </filter>

        <filter id="eg-line-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.5" result="b" />
          <feComposite in="SourceGraphic" in2="b" operator="over" />
        </filter>
      </defs>

      {/* Background */}
      <rect width="360" height="390" fill="url(#eg-bg)" rx="16" />

      {/* Ambient purple glow around orb */}
      <circle cx={CX} cy={CY} r="100" fill="#7c3aed" opacity="0.15" filter="url(#eg-ambient)" />
      <circle cx={CX} cy={CY} r="55"  fill="#9333ea" opacity="0.12" filter="url(#eg-ambient)" />

      {/* Ambient amber glow near Jazz Night */}
      <circle cx="308" cy="148" r="55" fill="#f5a86b" opacity="0.10" filter="url(#eg-ambient)" />

      {/* Orbit rings around center */}
      <ellipse cx={CX} cy={CY} rx="76" ry="26" fill="none" stroke="#6d28d9" strokeWidth="0.6" opacity="0.30" transform={`rotate(-18,${CX},${CY})`} />
      <ellipse cx={CX} cy={CY} rx="70" ry="22" fill="none" stroke="#4f14a8" strokeWidth="0.5" opacity="0.22" transform={`rotate(28,${CX},${CY})`} />

      {/* Connection lines — drawn before nodes so nodes sit on top */}
      {NODES.map((n) => {
        const color = n.amber ? '#c87533' : '#6d28d9';
        const thin  = n.amber ? '#f5a86b' : '#a585ff';
        return (
          <g key={`line-${n.id}`}>
            <line x1={CX} y1={CY} x2={n.x} y2={n.y} stroke={color} strokeWidth="1.2" opacity="0.45" filter="url(#eg-line-glow)" />
            <line x1={CX} y1={CY} x2={n.x} y2={n.y} stroke={thin}  strokeWidth="0.6" opacity="0.65" />
          </g>
        );
      })}

      {/* Small dot beads along each line (midpoints) */}
      {NODES.map((n) => {
        const mx = (CX + n.x) / 2;
        const my = (CY + n.y) / 2;
        const c  = n.amber ? '#f5c87a' : '#a585ff';
        return <circle key={`bead-${n.id}`} cx={mx} cy={my} r="2.2" fill={c} opacity="0.65" />;
      })}

      {/* Center orb halo */}
      <circle cx={CX} cy={CY} r="78" fill="url(#eg-orb-halo)" />

      {/* Center orb */}
      <circle cx={CX} cy={CY} r="40" fill="url(#eg-orb)" filter="url(#eg-orb-glow)" />
      <circle cx={CX} cy={CY} r="40" fill="none" stroke="#a585ff" strokeWidth="0.9" opacity="0.55" />
      <circle cx={CX} cy={CY} r="33" fill="none" stroke="#c47bff" strokeWidth="0.5" opacity="0.25" />
      {/* Inner highlight */}
      <ellipse cx={CX - 9} cy={CY - 10} rx="11" ry="8" fill="white" opacity="0.10" />

      {/* Nodes */}
      {NODES.map((n) => {
        const gradId  = n.amber ? 'eg-node-jazz' : 'eg-node';
        const filterId = n.amber ? 'eg-jazz-glow' : 'eg-node-glow';
        const strokeInner = n.amber ? '#c87533' : '#5b3db5';
        const strokeOuter = n.amber ? '#f5a86b' : '#7c5ce0';
        const labelColor  = n.amber ? '#f5c87a' : '#a0c4ff';

        // Text lines: label lines + date
        const lines = n.label;
        const totalTextLines = lines.length + 1; // +1 for date
        const lineH = 11;
        const blockH = totalTextLines * lineH;
        // Start text at node center + some offset below icon
        const textStartY = n.y + 8;

        return (
          <g key={n.id}>
            {/* Glow backdrop */}
            <circle cx={n.x} cy={n.y} r={NR} fill={`url(#${gradId})`} filter={`url(#${filterId})`} />
            {/* Outer stroke */}
            <circle cx={n.x} cy={n.y} r={NR} fill="none" stroke={strokeInner} strokeWidth="1.3" />
            <circle cx={n.x} cy={n.y} r={NR} fill="none" stroke={strokeOuter} strokeWidth="0.5" opacity="0.45" />

            {/* Icon */}
            <NodeIcon id={n.id} x={n.x} y={n.y} />

            {/* Label lines */}
            {lines.map((line, i) => (
              <text
                key={i}
                x={n.x}
                y={textStartY + i * lineH}
                textAnchor="middle"
                fill="white"
                fontSize="9"
                fontWeight="600"
                fontFamily="system-ui, -apple-system, sans-serif"
              >
                {line}
              </text>
            ))}
            {/* Date */}
            <text
              x={n.x}
              y={textStartY + lines.length * lineH}
              textAnchor="middle"
              fill={labelColor}
              fontSize="7.5"
              fontFamily="system-ui, -apple-system, sans-serif"
              opacity="0.85"
            >
              {n.date}
            </text>
          </g>
        );
      })}

      {/* Decorative floating orb bubbles */}
      <circle cx="335" cy="358" r="9"  fill="none" stroke="#5b3db5" strokeWidth="0.8" opacity="0.35" />
      <circle cx="335" cy="358" r="5"  fill="#0d0930" stroke="#7c5ce0" strokeWidth="0.5" opacity="0.3" />
      <circle cx="22"  cy="250" r="7"  fill="none" stroke="#5b3db5" strokeWidth="0.8" opacity="0.28" />
      <circle cx="22"  cy="250" r="3.5" fill="#0d0930" opacity="0.4" />
      <circle cx="348" cy="188" r="5.5" fill="none" stroke="#5b3db5" strokeWidth="0.7" opacity="0.25" />
      <circle cx="155" cy="42"  r="7"  fill="none" stroke="#5b3db5" strokeWidth="0.8" opacity="0.28" />
      <circle cx="155" cy="42"  r="3.5" fill="#0d0930" opacity="0.4" />
      <circle cx="220" cy="368" r="6"  fill="none" stroke="#5b3db5" strokeWidth="0.7" opacity="0.25" />

      {/* Star/particle scatter */}
      {([
        [128, 52, 1.4, '#a585ff', 0.6],
        [222, 38, 1.0, '#7c5ce0', 0.5],
        [298, 68, 1.8, '#a585ff', 0.4],
        [322, 205, 1.3, '#c47bff', 0.5],
        [332, 268, 1.0, '#7c5ce0', 0.4],
        [262, 355, 1.5, '#a585ff', 0.45],
        [132, 372, 1.0, '#5b3db5', 0.5],
        [28, 345, 1.8, '#7c5ce0', 0.3],
        [18, 118, 1.3, '#a585ff', 0.4],
        [160, 355, 0.9, '#c47bff', 0.4],
        [344, 338, 1.8, '#f5a86b', 0.28],
        [350, 82,  1.3, '#a585ff', 0.28],
        [95,  370, 1.0, '#a585ff', 0.35],
        [310, 370, 1.2, '#7c5ce0', 0.3],
        [38,  68,  1.5, '#c47bff', 0.3],
      ] as const).map(([px, py, pr, pc, po], i) => (
        <circle key={i} cx={px} cy={py} r={pr} fill={pc} opacity={po} />
      ))}

      {/* Title */}
      <text
        x="18" y="28"
        fill="white"
        fontSize="9.5"
        letterSpacing="2.5"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontWeight="600"
        opacity="0.55"
      >
        EXPERIENCE GRAPH
      </text>
    </svg>
  );
}
