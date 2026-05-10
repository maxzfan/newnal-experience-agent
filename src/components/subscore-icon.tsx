/**
 * Maps subscore names to icons and labels.
 *
 * The schema field `enjoyment` is the AI-generated interest-match score.
 * The user-rated enjoyment lives in `metadata.userEnjoyment` and surfaces
 * as a separate `userEnjoyment` pill that uses a gradient-color background
 * matching the EnjoymentSlider.
 */

import { scoreColors } from '@/lib/scoring/score-color';

type SubscoreName =
  | 'healthImpact'
  | 'valueForMoney'
  | 'enjoyment'
  | 'socialFit'
  | 'scheduleFit'
  | 'valuesAlignment'
  | 'styleMatch'
  | 'userEnjoyment';

export interface SubscoreConfig {
  label: string;
  icon: string;
}

export const SUBSCORE_CONFIG: Record<SubscoreName, SubscoreConfig> = {
  healthImpact: { label: 'Health', icon: '❤️' },
  valueForMoney: { label: 'Value', icon: '💰' },
  // AI-generated category interest match. Schema field stays `enjoyment`;
  // display label renamed to avoid colliding with the user's enjoyment.
  enjoyment: { label: 'Interest', icon: '🎯' },
  socialFit: { label: 'Social', icon: '👥' },
  scheduleFit: { label: 'Schedule', icon: '⏰' },
  valuesAlignment: { label: 'Values', icon: '⭐' },
  styleMatch: { label: 'Style', icon: '🎨' },
  userEnjoyment: { label: 'Enjoyment', icon: '💖' },
};

export function getSubscoreConfig(subscoreName: string): SubscoreConfig {
  return (
    SUBSCORE_CONFIG[subscoreName as SubscoreName] || {
      label: subscoreName,
      icon: '•',
    }
  );
}

export function SubscorePill({
  name,
  score,
}: {
  name: string;
  score: number;
}) {
  const config = getSubscoreConfig(name);
  const isUserEnjoyment = name === 'userEnjoyment';
  const { main, edge } = scoreColors(score);

  // userEnjoyment pill uses the same red→green gradient as the slider so
  // the visual language stays consistent with the home Rate card.
  const background = isUserEnjoyment
    ? `linear-gradient(135deg, ${main}, ${edge})`
    : 'rgba(165, 133, 255, 0.10)';
  const borderColor = isUserEnjoyment ? edge : 'var(--border-subtle)';
  const textColor = isUserEnjoyment ? '#fff' : 'var(--text-primary)';

  return (
    <div
      className="flex items-center gap-1 px-2.5 py-1 rounded-full"
      style={{
        background,
        border: `1px solid ${borderColor}`,
        color: textColor,
        boxShadow: isUserEnjoyment
          ? `0 0 10px ${main}`
          : 'inset 0 0 0 1px rgba(255, 255, 255, 0.02)',
      }}
    >
      <span className="text-sm leading-none">{config.icon}</span>
      <span className="text-xs font-semibold leading-none">
        {score.toFixed(1)}
      </span>
    </div>
  );
}
