'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

export function ConcertNudge() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 600);
    return () => clearTimeout(t);
  }, []);

  if (!visible) return null;

  return (
    <div
      style={{
        padding: '12px 12px 0',
        animation: 'nudge-slide-in 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) both',
      }}
    >
      <style>{`
        @keyframes nudge-slide-in {
          from { opacity: 0; transform: translateY(-16px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

      <Link
        href="/experiences/new"
        style={{ textDecoration: 'none', display: 'block' }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px 14px',
            borderRadius: 16,
            background: 'rgba(20, 18, 40, 0.92)',
            border: '1px solid rgba(165, 133, 255, 0.35)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.55), 0 0 0 1px rgba(245,168,107,0.08)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              flexShrink: 0,
              width: 44,
              height: 44,
              borderRadius: 10,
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
                fontSize: 13,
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
                marginTop: 1,
                lineHeight: 1.4,
              }}
            >
              Tap to log the experience and get your score.
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}
