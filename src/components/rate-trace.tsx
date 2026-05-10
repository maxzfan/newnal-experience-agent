'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface RateTraceProps {
  experienceId: string;
  runId: number;
}

interface Subscores {
  healthImpact: number;
  valueForMoney: number;
  enjoyment: number;
  socialFit: number;
  scheduleFit: number;
  valuesAlignment: number;
  styleMatch: number;
}

const SUBSCORE_LABELS: Record<keyof Subscores, { label: string; description: string }> = {
  healthImpact: {
    label: '💚 Health Impact',
    description: 'How well this aligns with your health goals and wellness',
  },
  valueForMoney: {
    label: '💰 Value for Money',
    description: 'Cost value relative to your typical spending',
  },
  enjoyment: {
    label: '😊 Enjoyment',
    description: 'Category and tags match your interests',
  },
  socialFit: {
    label: '👥 Social Fit',
    description: 'How the social setting matches your preferences',
  },
  scheduleFit: {
    label: '⏰ Schedule Fit',
    description: 'Whether the timing works with your schedule',
  },
  valuesAlignment: {
    label: '✨ Values Alignment',
    description: 'How well this matches your values and principles',
  },
  styleMatch: {
    label: '🎨 Style Match',
    description: 'Aesthetic and style compatibility with your preferences',
  },
};

const SUBSCORE_KEYS = Object.keys(SUBSCORE_LABELS) as Array<keyof Subscores>;

export function RateTrace({ experienceId, runId }: RateTraceProps) {
  const router = useRouter();
  const [status, setStatus] = useState<'scoring' | 'complete' | 'error'>('scoring');
  const [error, setError] = useState<string | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [subscores, setSubscores] = useState<Subscores | null>(null);
  const [rationale, setRationale] = useState<string | null>(null);
  const [activeSubscore, setActiveSubscore] = useState(0);

  useEffect(() => {
    if (status !== 'scoring') return;
    const interval = setInterval(() => {
      setActiveSubscore((i) => (i + 1) % SUBSCORE_KEYS.length);
    }, 500);
    return () => clearInterval(interval);
  }, [status]);

  useEffect(() => {
    const scoreExperience = async () => {
      try {
        const response = await fetch('/api/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ experienceId, runId }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Scoring failed');
        }

        const data = await response.json();
        console.log('[rate-trace] Scoring response:', data);
        setScore(data.score);
        setSubscores(data.subscores);
        setRationale(data.rationale);
        setStatus('complete');

        setTimeout(() => router.refresh(), 1000);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Scoring failed');
        setStatus('error');
      }
    };

    scoreExperience();
  }, [experienceId, runId, router]);

  if (status === 'error') {
    return (
      <Card
        style={{
          padding: '24px',
          background: 'rgba(255, 143, 177, 0.08)',
          border: '1px solid var(--accent-rose)',
        }}
      >
        <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--accent-rose)', marginBottom: '8px' }}>
          Error during scoring
        </div>
        <div style={{ fontSize: '13px', color: 'var(--accent-rose)', marginBottom: '16px', opacity: 0.8 }}>
          {error}
        </div>
        <Button onClick={() => router.refresh()}>Retry</Button>
      </Card>
    );
  }

  return (
    <>
      <style>{`
        @keyframes omni-pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.5; transform: scale(0.85); } }
        @keyframes omni-shimmer { 0% { background-position: -200% center; } 100% { background-position: 200% center; } }
      `}</style>
      <Card
        style={{
          padding: '24px',
          background: 'var(--bg-glass)',
          border: '1px solid var(--border-subtle)',
          boxShadow: '0 16px 40px -20px rgba(0,0,0,0.7)',
        }}
      >
        <div style={{ marginBottom: '20px' }}>
          <h2
            style={{
              fontSize: '18px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-syne), ui-serif, Georgia, serif',
              marginBottom: '4px',
            }}
          >
            {status === 'complete' ? 'Scoring complete' : 'Analyzing…'}
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            {status === 'complete'
              ? 'Your experience has been scored across 7 dimensions.'
              : 'Omni is evaluating each dimension of your experience.'}
          </p>
        </div>

        {/* Subcategory list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {SUBSCORE_KEYS.map((key, i) => {
            const info = SUBSCORE_LABELS[key];
            const isActive = status === 'scoring' && i === activeSubscore;
            const isDone = status === 'complete' || (status === 'scoring' && i < activeSubscore);
            const subscore = subscores?.[key];

            return (
              <div
                key={key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: `1px solid ${isActive ? 'rgba(165,133,255,0.4)' : 'var(--border-subtle)'}`,
                  background: isActive
                    ? 'rgba(165,133,255,0.10)'
                    : isDone
                    ? 'rgba(165,133,255,0.04)'
                    : 'rgba(255,255,255,0.02)',
                  transition: 'all 0.35s ease',
                  boxShadow: isActive ? '0 0 16px rgba(165,133,255,0.15)' : 'none',
                }}
              >
                {/* Indicator dot */}
                <div style={{ flexShrink: 0, width: 8, height: 8, borderRadius: '50%',
                  background: isActive
                    ? 'var(--accent-purple)'
                    : isDone
                    ? 'rgba(165,133,255,0.5)'
                    : 'var(--border-subtle)',
                  animation: isActive ? 'omni-pulse 0.9s ease-in-out infinite' : 'none',
                }} />

                {/* Label */}
                <span style={{
                  fontSize: '13px',
                  fontWeight: isActive ? 600 : 400,
                  color: isActive ? 'var(--text-primary)' : isDone ? 'var(--text-muted)' : 'var(--text-subtle)',
                  flex: 1,
                  transition: 'color 0.3s',
                }}>
                  {info.label}
                </span>

                {/* Score (when complete) or shimmer (when active) */}
                {subscore !== undefined ? (
                  <span style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: subscore >= 7
                      ? 'var(--accent-amber)'
                      : subscore >= 5
                      ? 'var(--accent-blue)'
                      : 'var(--accent-rose)',
                  }}>
                    {subscore.toFixed(1)}
                  </span>
                ) : isActive ? (
                  <div style={{
                    width: 32,
                    height: 8,
                    borderRadius: 4,
                    background: 'linear-gradient(90deg, rgba(165,133,255,0.2) 0%, rgba(165,133,255,0.6) 50%, rgba(165,133,255,0.2) 100%)',
                    backgroundSize: '200% auto',
                    animation: 'omni-shimmer 1.2s linear infinite',
                  }} />
                ) : null}
              </div>
            );
          })}
        </div>

        {/* Score display on complete */}
        {score !== null && status === 'complete' && (
          <div
            style={{
              marginTop: '20px',
              paddingTop: '16px',
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'baseline',
              gap: '8px',
            }}
          >
            <span style={{
              fontSize: '42px',
              fontWeight: 700,
              background: 'linear-gradient(135deg, var(--accent-amber) 0%, var(--accent-purple) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}>
              {score.toFixed(1)}
            </span>
            <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>/ 10</span>
          </div>
        )}

        {rationale && (
          <p style={{
            marginTop: '12px',
            fontSize: '13px',
            fontStyle: 'italic',
            color: 'var(--text-muted)',
            lineHeight: 1.6,
          }}>
            {rationale}
          </p>
        )}
      </Card>
    </>
  );
}
