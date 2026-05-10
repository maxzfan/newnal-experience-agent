'use client';

/**
 * SubscoresGrid: Display all 7 subscores with gradient circles and labels.
 *
 * - Optional self-reported "barring everything else, how much did you enjoy
 *   the experience?" row at the top.
 * - Each subscore row has an expandable chevron that reveals the LLM's
 *   per-category reasoning.
 */

import { useState } from 'react';
import { Card } from '@/components/ui/card';

interface SubscoresGridProps {
  subscores: Record<string, number>;
  rationales?: Record<string, string>;
  userEnjoyment?: number;
}

const SUBSCORE_CONFIG: Record<string, { name: string }> = {
  healthImpact: { name: 'Health Impact' },
  valueForMoney: { name: 'Value for Money' },
  enjoyment: { name: 'Enjoyment' },
  socialFit: { name: 'Social Fit' },
  scheduleFit: { name: 'Schedule Fit' },
  valuesAlignment: { name: 'Values Alignment' },
  styleMatch: { name: 'Style Match' },
};

// Interpolate a score 0-10 along red → yellow → green using HSL hue.
// 0 → hue 0 (red), 5 → hue 60 (yellow), 10 → hue 140 (deep green).
function scoreColors(score: number) {
  const clamped = Math.max(0, Math.min(10, score));
  const hue = (clamped / 10) * 120;
  const lightness =
    clamped >= 5 ? 45 - (clamped - 5) * 2 : 55 - (5 - clamped) * 1;
  const main = `hsl(${hue}, 70%, ${lightness}%)`;
  const edge = `hsl(${hue}, 75%, ${Math.max(lightness - 12, 22)}%)`;
  return { main, edge };
}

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
    <div className="border border-slate-200 rounded-lg">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 p-3 text-left hover:bg-slate-50 cursor-pointer"
        aria-expanded={open}
      >
        <ScoreCircle score={score} />
        <span className="flex-1 text-sm font-medium text-slate-800">
          {name}
        </span>
        <span className="ml-auto inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200">
          <ChevronDown open={open} />
        </span>
      </button>
      {open && (
        <div className="px-3 pb-3 pt-0 text-sm text-slate-600 leading-relaxed">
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

function UserEnjoymentRow({ score }: { score: number }) {
  return (
    <div className="border border-slate-200 rounded-lg p-3 bg-slate-50/50">
      <div className="flex items-center gap-3">
        <ScoreCircle score={score} size={48} />
        <div className="flex-1 min-w-0">
          <div className="text-xs uppercase tracking-wide text-slate-500 font-semibold">
            Your enjoyment
          </div>
          <div className="text-sm text-slate-800">
            Barring everything else,{' '}
            <span className="font-semibold">{userEnjoymentLabel(score)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SubscoresGrid({
  subscores,
  rationales,
  userEnjoyment,
}: SubscoresGridProps) {
  const items = Object.entries(subscores)
    .filter(([key]) => key in SUBSCORE_CONFIG)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, score]) => ({
      key,
      name: SUBSCORE_CONFIG[key].name,
      score,
      rationale: rationales?.[key],
    }));

  const compositeScore =
    items.length > 0
      ? items.reduce((sum, item) => sum + item.score, 0) / items.length
      : 5.0;

  return (
    <Card className="p-6 bg-white border-slate-200">
      <h3 className="text-lg font-semibold text-slate-900 mb-4">Breakdown</h3>

      {typeof userEnjoyment === 'number' && (
        <div className="mb-4">
          <UserEnjoymentRow score={userEnjoyment} />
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

      {/* Composite Score */}
      <div className="border-t pt-4 flex items-center gap-3">
        <ScoreCircle score={compositeScore} size={56} fontSize={18} />
        <div className="font-semibold text-slate-900">Overall</div>
      </div>
    </Card>
  );
}
