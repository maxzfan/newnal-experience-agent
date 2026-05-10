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

export function RateTrace({ experienceId, runId }: RateTraceProps) {
  const router = useRouter();
  const [status, setStatus] = useState<'scoring' | 'complete' | 'error'>('scoring');
  const [error, setError] = useState<string | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [subscores, setSubscores] = useState<Subscores | null>(null);
  const [rationale, setRationale] = useState<string | null>(null);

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
      <Card style={{ padding: '24px', backgroundColor: '#fee2e2', borderColor: '#fecaca' }}>
        <div style={{ fontSize: '14px', fontWeight: '600', color: '#991b1b', marginBottom: '8px' }}>
          Error during scoring
        </div>
        <div style={{ fontSize: '13px', color: '#dc2626', marginBottom: '16px' }}>
          {error}
        </div>
        <Button onClick={() => router.refresh()}>Retry</Button>
      </Card>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Main Score Card */}
      <Card style={{ padding: '24px', backgroundColor: '#fff' }}>
        <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#111827', marginBottom: '16px' }}>
          {status === 'complete' ? 'Scoring Complete' : 'Scoring in Progress...'}
        </h2>

        {score !== null && (
          <div style={{ marginBottom: '16px', padding: '20px', backgroundColor: '#f0f9ff', borderRadius: '8px', borderLeft: '4px solid #2563eb' }}>
            <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#2563eb' }}>
              {score.toFixed(1)}/10
            </div>
            <div style={{ fontSize: '13px', color: '#666', marginTop: '4px' }}>
              Your personalized score
            </div>
          </div>
        )}

        {rationale && (
          <div style={{ fontSize: '14px', color: '#374151', fontStyle: 'italic', lineHeight: '1.6', paddingTop: '8px', borderTop: '1px solid #e5e7eb' }}>
            {rationale}
          </div>
        )}

        {status === 'scoring' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '16px' }}>
            <div style={{ display: 'flex', gap: '4px' }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{
                  width: '8px',
                  height: '8px',
                  backgroundColor: '#2563eb',
                  borderRadius: '50%',
                  animation: `pulse 0.6s infinite ${i * 0.2}s`,
                }} />
              ))}
            </div>
            <span style={{ fontSize: '14px', color: '#6b7280' }}>Analyzing...</span>
            <style>{`@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }`}</style>
          </div>
        )}
      </Card>

      {/* Subscores Grid */}
      {subscores && (
        <Card style={{ padding: '24px', backgroundColor: '#fff' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', marginBottom: '16px' }}>
            Breakdown (7 Dimensions)
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            {(Object.keys(subscores) as Array<keyof Subscores>).map(key => {
              const info = SUBSCORE_LABELS[key];
              const value = subscores[key];
              const color = value >= 7 ? '#10b981' : value >= 5 ? '#f59e0b' : '#ef4444';

              return (
                <div key={key} style={{
                  padding: '12px',
                  backgroundColor: '#f9fafb',
                  borderRadius: '6px',
                  border: `1px solid #e5e7eb`,
                }}>
                  <div style={{ fontSize: '13px', fontWeight: '600', color: '#111827', marginBottom: '4px' }}>
                    {info.label}
                  </div>
                  <div style={{ fontSize: '20px', fontWeight: 'bold', color, marginBottom: '4px' }}>
                    {value.toFixed(1)}
                  </div>
                  <div style={{ fontSize: '12px', color: '#6b7280', lineHeight: '1.4' }}>
                    {info.description}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
