import Link from 'next/link';

export default function NotificationsPage() {
  return (
    <div className="relative flex flex-col min-h-full pb-28" style={{ background: 'var(--bg-base)' }}>
      <header className="px-5 pt-7 pb-4">
        <div
          className="text-[10px] uppercase tracking-[0.18em] font-semibold mb-1"
          style={{ color: 'var(--accent-amber)' }}
        >
          What's new
        </div>
        <h1
          className="text-3xl"
          style={{
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-syne), ui-serif, Georgia, serif',
            fontWeight: 500,
            letterSpacing: '-0.01em',
          }}
        >
          Notifications
        </h1>
      </header>

      <div className="flex-1 px-4 space-y-3">
        <Link
          href={`/experiences/new?name=${encodeURIComponent('The Late Night RNB Experience Tour')}&category=activity&tags=${encodeURIComponent('concert, late-night, social')}&cost=120&socialShape=small_group&startTime=2026-05-09T21%3A00&imageUrl=${encodeURIComponent('/concert-noise-complaints.png')}`}
          style={{ textDecoration: 'none', display: 'block' }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '14px 16px',
              borderRadius: 16,
              background: 'var(--bg-glass)',
              border: '1px solid rgba(165, 133, 255, 0.35)',
              boxShadow: '0 8px 24px -12px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.04)',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                flexShrink: 0,
                width: 56,
                height: 56,
                borderRadius: 12,
                overflow: 'hidden',
              }}
            >
              <img
                src="/concert-noise-complaints.png"
                alt="Concert"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: 'var(--text-muted)',
                  marginBottom: 2,
                }}
              >
                Omni
              </div>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  lineHeight: 1.35,
                }}
              >
                Concert last night?
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--text-muted)',
                  marginTop: 2,
                  lineHeight: 1.4,
                }}
              >
                Tap to log the experience and get your score.
              </div>
            </div>
          </div>
        </Link>
      </div>

    </div>
  );
}
