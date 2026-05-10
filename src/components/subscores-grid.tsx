'use client';

/**
 * SubscoresGrid: Display all 7 subscores with gradient circles and labels.
 *
 * - Optional self-reported "barring everything else, how much did you enjoy
 *   the experience?" row at the top, with an expandable chevron to re-rate.
 * - Each subscore row has an expandable chevron that reveals the LLM's
 *   per-category reasoning.
 */

import { useState, useRef, useEffect, useTransition } from 'react';
import { Card } from '@/components/ui/card';
import { scoreColors } from '@/lib/scoring/score-color';
import { EnjoymentSlider } from '@/components/enjoyment-slider';
import { updateUserEnjoyment } from '@/app/actions/update-user-enjoyment';

interface SubscoresGridProps {
  subscores: Record<string, number>;
  rationales?: Record<string, string>;
  userEnjoyment?: number;
  experienceId?: string;
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

const SUBSCORE_CONFIG: Record<string, { name: string }> = {
  healthImpact: { name: 'Health Impact' },
  valueForMoney: { name: 'Value for Money' },
  // Display-only rename: schema field stays `enjoyment` (AI-scored interest match).
  // User-rated enjoyment surfaces separately as the userEnjoyment row.
  enjoyment: { name: 'Interest Match' },
  socialFit: { name: 'Social Fit' },
  scheduleFit: { name: 'Schedule Fit' },
  valuesAlignment: { name: 'Values Alignment' },
  styleMatch: { name: 'Style Match' },
};

function ScoreCircle({
  score,
  size = 48,
  fontSize = 16,
}: {
  score: number;
  size?: number;
  fontSize?: number;
}) {
  const { main, edge } = scoreColors(score);
  return (
    <div
      className="rounded-full shrink-0 flex items-center justify-center font-semibold text-white transition-all duration-300"
      style={{
        width: size,
        height: size,
        fontSize,
        background: `radial-gradient(circle at 30% 30%, ${main} 0%, ${edge} 100%)`,
        boxShadow: `0 1px 3px rgba(0,0,0,0.10), inset 0 0 0 1px ${edge}`,
        textShadow: '0 1px 1px rgba(0,0,0,0.25)',
      }}
    >
      {score.toFixed(1)}
    </div>
  );
}

function ChevronDown({ open }: { open: boolean }) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="transition-transform duration-200"
      style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
      aria-hidden
    >
      <path d="M5 8l5 5 5-5" />
    </svg>
  );
}

function SubscoreRow({
  name,
  score,
  rationale,
}: {
  name: string;
  score: number;
  rationale?: string;
}) {
  const [open, setOpen] = useState(false);
  const body =
    rationale && rationale.trim()
      ? rationale
      : 'No detailed reasoning available for this category yet.';

  return (
    <div
      className="rounded-xl"
      style={{
        background: 'var(--bg-glass)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 p-3 text-left cursor-pointer transition-colors"
        style={{ color: 'var(--text-primary)' }}
        aria-expanded={open}
      >
        <ScoreCircle score={score} />
        <span className="flex-1 text-sm font-medium">{name}</span>
        <span
          className="ml-auto inline-flex items-center justify-center w-7 h-7 rounded-full"
          style={{
            background: 'rgba(165, 133, 255, 0.12)',
            color: 'var(--text-muted)',
          }}
        >
          <ChevronDown open={open} />
        </span>
      </button>
      {open && (
        <div
          className="px-3 pb-3 pt-0 text-sm leading-relaxed"
          style={{ color: 'var(--text-muted)' }}
        >
          {body}
        </div>
      )}
    </div>
  );
}

function userEnjoymentLabel(score: number) {
  if (score <= 2) return 'Hated it';
  if (score <= 4) return 'Meh';
  if (score <= 6) return 'It was fine';
  if (score <= 8) return 'Really liked it';
  return 'Loved it';
}

function UserEnjoymentRow({
  score,
  onChange,
  saveState,
}: {
  score: number;
  onChange: (v: number) => void;
  saveState: SaveState;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="rounded-xl"
      style={{
        background: 'var(--bg-glass-strong)',
        border: '1px solid var(--border-strong)',
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 p-3 text-left cursor-pointer transition-colors"
        style={{ color: 'var(--text-primary)' }}
        aria-expanded={open}
      >
        <ScoreCircle score={score} size={48} />
        <div className="flex-1 min-w-0">
          <div
            className="text-xs uppercase tracking-wide font-semibold"
            style={{ color: 'var(--accent-amber)' }}
          >
            Your enjoyment
          </div>
          <div className="text-sm" style={{ color: 'var(--text-primary)' }}>
            Barring everything else,{' '}
            <span className="font-semibold">{userEnjoymentLabel(score)}</span>
          </div>
        </div>
        <span
          className="ml-auto inline-flex items-center justify-center w-7 h-7 rounded-full shrink-0"
          style={{
            background: 'rgba(245, 168, 107, 0.12)',
            color: 'var(--text-muted)',
          }}
        >
          <ChevronDown open={open} />
        </span>
      </button>
      {open && (
        <div className="px-3 pb-3 pt-0">
          <EnjoymentSlider value={score} onChange={onChange} />
          <div
            className="mt-1 text-[11px] h-4"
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
            {saveState === 'error' && "Couldn’t save — try again"}
          </div>
        </div>
      )}
    </div>
  );
}

const SAVE_DEBOUNCE_MS = 300;

export function SubscoresGrid({
  subscores,
  rationales,
  userEnjoyment,
  experienceId,
}: SubscoresGridProps) {
  const [localEnjoyment, setLocalEnjoyment] = useState<number | undefined>(userEnjoyment);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [, startTransition] = useTransition();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didMount = useRef(false);

  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    if (localEnjoyment === undefined || !experienceId) return;

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSaveState('saving');
      startTransition(() => {
        updateUserEnjoyment(experienceId, localEnjoyment)
          .then(() => {
            setSaveState('saved');
            setTimeout(() => setSaveState((s) => (s === 'saved' ? 'idle' : s)), 1500);
          })
          .catch(() => setSaveState('error'));
      });
    }, SAVE_DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [localEnjoyment, experienceId]);

  const items = Object.entries(subscores)
    .filter(([key]) => key in SUBSCORE_CONFIG)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, score]) => ({
      key,
      name: SUBSCORE_CONFIG[key].name,
      score,
      rationale: rationales?.[key],
    }));

  // Overall blends the AI subscores with the user's self-rated enjoyment
  // (when present), matching the composite shown on the feed and detail hero.
  const aiSum = items.reduce((sum, item) => sum + item.score, 0);
  const includesUser = typeof localEnjoyment === 'number';
  const denominator = items.length + (includesUser ? 1 : 0);
  const compositeScore =
    denominator > 0
      ? (aiSum + (includesUser ? localEnjoyment! : 0)) / denominator
      : 5.0;

  return (
    <Card
      className="p-6"
      style={{
        background: 'var(--bg-glass)',
        border: '1px solid var(--border-subtle)',
        color: 'var(--text-primary)',
      }}
    >
      <h3
        className="text-lg font-semibold mb-4"
        style={{ color: 'var(--text-primary)' }}
      >
        Breakdown
      </h3>

      {typeof localEnjoyment === 'number' && (
        <div className="mb-4">
          <UserEnjoymentRow
            score={localEnjoyment}
            onChange={setLocalEnjoyment}
            saveState={saveState}
          />
        </div>
      )}

      <div className="flex flex-col gap-2 mb-6">
        {items.map((item) => (
          <SubscoreRow
            key={item.key}
            name={item.name}
            score={item.score}
            rationale={item.rationale}
          />
        ))}
      </div>

      <div
        className="pt-4 flex items-center gap-3"
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        <ScoreCircle score={compositeScore} size={56} fontSize={18} />
        <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
          Overall
        </div>
      </div>
    </Card>
  );
}
