'use client';

/**
 * SubscoresGrid: Display all 7 subscores with bars and labels
 *
 * Shows:
 * - All 7 subscores in a compact grid
 * - Each with name, icon, score 0-10 bar, and numerical value
 * - Composite score at the bottom
 */

import { Card } from '@/components/ui/card';

interface SubscoresGridProps {
  subscores: Record<string, number>;
}

// Icon and display name for each subscore
const SUBSCORE_CONFIG: Record<
  string,
  { name: string; icon: string; color: string }
> = {
  healthImpact: {
    name: 'Health Impact',
    icon: '❤️',
    color: 'bg-red-500',
  },
  valueForMoney: {
    name: 'Value for Money',
    icon: '💰',
    color: 'bg-green-500',
  },
  enjoyment: {
    name: 'Enjoyment',
    icon: '😊',
    color: 'bg-yellow-500',
  },
  socialFit: {
    name: 'Social Fit',
    icon: '👥',
    color: 'bg-blue-500',
  },
  scheduleFit: {
    name: 'Schedule Fit',
    icon: '⏰',
    color: 'bg-purple-500',
  },
  valuesAlignment: {
    name: 'Values Alignment',
    icon: '🎯',
    color: 'bg-indigo-500',
  },
  styleMatch: {
    name: 'Style Match',
    icon: '✨',
    color: 'bg-pink-500',
  },
};

function ScoreBar({ score }: { score: number }) {
  const percentage = (score / 10) * 100;
  return (
    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
      <div
        className="bg-blue-500 h-full transition-all duration-300"
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}

function SubscoreItem({
  name,
  icon,
  score,
}: {
  name: string;
  icon: string;
  score: number;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">{icon}</span>
          <span className="text-xs font-medium text-slate-700">{name}</span>
        </div>
        <span className="text-sm font-semibold text-slate-900">
          {score.toFixed(1)}
        </span>
      </div>
      <ScoreBar score={score} />
    </div>
  );
}

export function SubscoresGrid({ subscores }: SubscoresGridProps) {
  // Filter to only known subscores
  const items = Object.entries(subscores)
    .filter(([key]) => key in SUBSCORE_CONFIG)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, score]) => ({
      key,
      name: SUBSCORE_CONFIG[key].name,
      icon: SUBSCORE_CONFIG[key].icon,
      score,
    }));

  // Compute composite score (average)
  const compositeScore =
    items.length > 0
      ? items.reduce((sum, item) => sum + item.score, 0) / items.length
      : 5.0;

  return (
    <Card className="p-6 bg-white border-slate-200">
      <h3 className="text-lg font-semibold text-slate-900 mb-4">Breakdown</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {items.map((item) => (
          <SubscoreItem
            key={item.key}
            name={item.name}
            icon={item.icon}
            score={item.score}
          />
        ))}
      </div>

      {/* Composite Score */}
      <div className="border-t pt-4">
        <div className="flex items-center justify-between mb-2">
          <div className="font-semibold text-slate-900">Overall</div>
          <div className="text-lg font-bold text-slate-900">
            {compositeScore.toFixed(1)}
          </div>
        </div>
        <ScoreBar score={compositeScore} />
      </div>
    </Card>
  );
}
