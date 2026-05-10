// TODO: replace with real recommendation source — see deferred plan.
// Static placeholder card matching the reference mockup. All content is
// hardcoded and illustrative; no recommendation engine is wired up yet.

import { Sparkles } from 'lucide-react';

const SAMPLE = {
  title: 'Candlelit chamber music picnic',
  location: 'Golden Gate Park',
  time: '7:30 PM',
  matchPct: 94,
  tags: ['Live Music', 'Outdoor', 'Intimate', 'Acoustic'],
  // Phrases highlighted in the rationale row — each gets a different accent.
  loved: [
    { text: 'cozy live music', color: 'var(--accent-amber)' },
    { text: 'handmade pasta', color: 'var(--accent-rose)' },
    { text: 'walkable evenings', color: 'var(--accent-blue)' },
  ],
} as const;

export function RecommendedTonightCard() {
  return (
    <section
      className="rounded-2xl p-4"
      style={{
        background: 'var(--bg-glass)',
        border: '1px solid var(--border-subtle)',
        boxShadow:
          '0 16px 40px -20px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
      }}
    >
      <div className="flex items-center justify-between mb-3">
        <div
          className="text-[10px] uppercase tracking-[0.15em] font-semibold"
          style={{ color: 'var(--accent-amber)' }}
        >
          Recommended for tonight
        </div>
        <span
          className="text-[10px] uppercase tracking-wider"
          style={{ color: 'var(--text-subtle)' }}
        >
          sample
        </span>
      </div>

      <div className="flex gap-3">
        <Thumbnail />
        <div className="flex-1 min-w-0">
          <h3
            className="text-base font-semibold leading-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            {SAMPLE.title}
          </h3>
          <p
            className="text-xs mt-1"
            style={{ color: 'var(--text-muted)' }}
          >
            <span style={{ color: 'var(--accent-amber)' }}>
              {SAMPLE.location}
            </span>
            {' · '}
            <span style={{ color: 'var(--accent-amber)' }}>{SAMPLE.time}</span>
          </p>
        </div>
        <MatchRing pct={SAMPLE.matchPct} />
      </div>

      <div className="flex flex-wrap gap-1.5 mt-3">
        {SAMPLE.tags.map((tag) => (
          <span
            key={tag}
            className="text-[11px] px-2.5 py-0.5 rounded-full"
            style={{
              background: 'rgba(165, 133, 255, 0.10)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            {tag}
          </span>
        ))}
      </div>

      <div
        className="mt-3 pt-3 flex items-start gap-2"
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        <Sparkles
          size={14}
          style={{ color: 'var(--accent-purple)', marginTop: 2 }}
        />
        <p
          className="text-xs leading-relaxed"
          style={{ color: 'var(--text-muted)' }}
        >
          Because you loved{' '}
          {SAMPLE.loved.map((phrase, i) => (
            <span key={phrase.text}>
              <span style={{ color: phrase.color, fontWeight: 500 }}>
                {phrase.text}
              </span>
              {i < SAMPLE.loved.length - 1
                ? i === SAMPLE.loved.length - 2
                  ? ', and '
                  : ', '
                : '.'}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

function Thumbnail() {
  return (
    <div
      className="shrink-0 rounded-xl overflow-hidden relative"
      style={{
        width: 76,
        height: 76,
        background:
          'radial-gradient(circle at 30% 25%, rgba(245, 168, 107, 0.55) 0%, rgba(165, 133, 255, 0.45) 45%, rgba(7, 5, 15, 0.95) 100%)',
        border: '1px solid var(--border-strong)',
        boxShadow: '0 0 18px rgba(245, 168, 107, 0.25)',
      }}
      aria-hidden
    >
      {/* tiny "candle" dots to evoke the picnic image */}
      <span
        className="absolute rounded-full"
        style={{
          width: 4,
          height: 4,
          left: '20%',
          top: '38%',
          background: '#fff5d6',
          boxShadow: '0 0 6px #ffb86b',
        }}
      />
      <span
        className="absolute rounded-full"
        style={{
          width: 3,
          height: 3,
          left: '52%',
          top: '50%',
          background: '#fff5d6',
          boxShadow: '0 0 5px #ffb86b',
        }}
      />
      <span
        className="absolute rounded-full"
        style={{
          width: 3,
          height: 3,
          left: '78%',
          top: '34%',
          background: '#fff5d6',
          boxShadow: '0 0 5px #ffb86b',
        }}
      />
    </div>
  );
}

function MatchRing({ pct }: { pct: number }) {
  const size = 64;
  const stroke = 4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (pct / 100) * circumference;

  return (
    <div
      className="shrink-0 relative flex items-center justify-center"
      style={{ width: size, height: size }}
      aria-label={`${pct} percent match`}
    >
      <svg width={size} height={size} className="absolute inset-0">
        <defs>
          <linearGradient id="match-ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--accent-amber)" />
            <stop offset="100%" stopColor="var(--accent-purple)" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(165, 133, 255, 0.15)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#match-ring-gradient)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="text-center leading-tight">
        <div
          className="text-base font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          {pct}
          <span
            className="text-[9px] align-top"
            style={{ color: 'var(--text-muted)' }}
          >
            %
          </span>
        </div>
        <div
          className="text-[8px] uppercase tracking-wider"
          style={{ color: 'var(--text-subtle)' }}
        >
          match
        </div>
      </div>
    </div>
  );
}
