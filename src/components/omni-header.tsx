import { Sparkle } from 'lucide-react';

export function OmniHeader() {
  return (
    <header
      className="relative px-5 pt-7 pb-5"
      style={{
        background:
          'radial-gradient(ellipse at 70% 0%, rgba(245, 168, 107, 0.18) 0%, transparent 60%)',
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h1
            className="text-5xl"
            style={{
              background:
                'linear-gradient(135deg, #f4f1ff 0%, #c8b8ff 45%, #f5a86b 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              fontFamily: 'var(--font-syne), system-ui, sans-serif',
              fontWeight: 700,
              letterSpacing: '-0.03em',
            }}
          >
            Omni
          </h1>
          <p
            className="text-sm"
            style={{ color: 'var(--text-muted)' }}
          >
            What you loved. What you&rsquo;ll love next.
          </p>
        </div>
        <AvatarOrb />
      </div>
    </header>
  );
}

function AvatarOrb() {
  return (
    <div
      className="relative flex items-center justify-center shrink-0 rounded-full"
      style={{
        width: 56,
        height: 56,
        background:
          'radial-gradient(circle at 35% 35%, rgba(245, 168, 107, 0.55) 0%, rgba(165, 133, 255, 0.35) 50%, rgba(7, 5, 15, 0.9) 100%)',
        border: '1px solid var(--border-strong)',
        boxShadow:
          '0 0 24px rgba(245, 168, 107, 0.35), inset 0 0 12px rgba(165, 133, 255, 0.4)',
      }}
      aria-hidden
    >
      <Sparkle
        size={18}
        style={{ color: 'var(--accent-amber)' }}
        strokeWidth={1.5}
      />
    </div>
  );
}
