'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { ChevronRight, Music } from 'lucide-react';
import { EnjoymentSlider } from '@/components/enjoyment-slider';
import { updateUserEnjoyment } from '@/app/actions/update-user-enjoyment';

interface RateLatestExperienceCardProps {
  experienceId: string;
  name: string;
  formattedDate: string;
  locationLabel?: string;
  initialEnjoyment: number;
}

const SAVE_DEBOUNCE_MS = 300;

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export function RateLatestExperienceCard({
  experienceId,
  name,
  formattedDate,
  locationLabel,
  initialEnjoyment,
}: RateLatestExperienceCardProps) {
  const [value, setValue] = useState(initialEnjoyment);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [, startTransition] = useTransition();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didMount = useRef(false);

  useEffect(() => {
    // Skip the initial render — only persist user-initiated changes.
    if (!didMount.current) {
      didMount.current = true;
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSaveState('saving');
      startTransition(() => {
        updateUserEnjoyment(experienceId, value)
          .then(() => {
            setSaveState('saved');
            setTimeout(
              () => setSaveState((s) => (s === 'saved' ? 'idle' : s)),
              1500
            );
          })
          .catch((err) => {
            console.error('updateUserEnjoyment failed:', err);
            setSaveState('error');
          });
      });
    }, SAVE_DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [value, experienceId]);

  return (
    <section
      className="rounded-2xl p-4"
      style={{
        background: 'var(--bg-glass)',
        border: '1px solid var(--border-subtle)',
        boxShadow:
          '0 12px 32px -16px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
      }}
    >
      <div className="flex items-start gap-3">
        <IconBadge />
        <div className="flex-1 min-w-0">
          <div
            className="text-[10px] uppercase tracking-[0.15em] font-semibold mb-1"
            style={{ color: 'var(--accent-amber)' }}
          >
            Rate your latest experience
          </div>
          <h2
            className="text-lg font-semibold leading-tight truncate"
            style={{ color: 'var(--text-primary)' }}
          >
            {name}
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {formattedDate}
            {locationLabel ? <> &middot; {locationLabel}</> : null}
          </p>
        </div>
        <Link
          href={`/experiences/${experienceId}`}
          className="shrink-0 flex items-center justify-center rounded-full"
          style={{
            width: 36,
            height: 36,
            background: 'rgba(165, 133, 255, 0.10)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-muted)',
          }}
          aria-label="Open experience"
        >
          <ChevronRight size={18} />
        </Link>
      </div>

      <div className="mt-4">
        <EnjoymentSlider value={value} onChange={setValue} />
      </div>

      <div
        className="mt-2 text-[11px] h-4"
        style={{
          color:
            saveState === 'error'
              ? 'var(--accent-rose)'
              : 'var(--text-subtle)',
        }}
        aria-live="polite"
      >
        {saveState === 'saving' && 'Saving…'}
        {saveState === 'saved' && 'Saved'}
        {saveState === 'error' && 'Couldn’t save — try again'}
      </div>
    </section>
  );
}

function IconBadge() {
  return (
    <div
      className="shrink-0 flex items-center justify-center rounded-full"
      style={{
        width: 44,
        height: 44,
        background:
          'radial-gradient(circle at 30% 30%, rgba(245, 168, 107, 0.45) 0%, rgba(165, 133, 255, 0.25) 60%, rgba(7, 5, 15, 0.6) 100%)',
        border: '1px solid var(--border-strong)',
        boxShadow: '0 0 16px rgba(245, 168, 107, 0.30)',
      }}
      aria-hidden
    >
      <Music size={18} style={{ color: 'var(--accent-amber)' }} />
    </div>
  );
}
