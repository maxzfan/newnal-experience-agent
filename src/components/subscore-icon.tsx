/**
 * Maps subscore names to icons and labels
 */

type SubscoreName =
  | 'healthImpact'
  | 'valueForMoney'
  | 'enjoyment'
  | 'socialFit'
  | 'scheduleFit'
  | 'valuesAlignment'
  | 'styleMatch';

export interface SubscoreConfig {
  label: string;
  icon: string;
  color: string; // Tailwind color class
}

export const SUBSCORE_CONFIG: Record<SubscoreName, SubscoreConfig> = {
  healthImpact: {
    label: 'Health',
    icon: '❤️',
    color: 'text-red-500',
  },
  valueForMoney: {
    label: 'Value',
    icon: '💰',
    color: 'text-green-500',
  },
  enjoyment: {
    label: 'Enjoyment',
    icon: '😊',
    color: 'text-yellow-500',
  },
  socialFit: {
    label: 'Social',
    icon: '👥',
    color: 'text-blue-500',
  },
  scheduleFit: {
    label: 'Schedule',
    icon: '⏰',
    color: 'text-purple-500',
  },
  valuesAlignment: {
    label: 'Values',
    icon: '⭐',
    color: 'text-indigo-500',
  },
  styleMatch: {
    label: 'Style',
    icon: '🎨',
    color: 'text-pink-500',
  },
};

export function getSubscoreConfig(subscoreName: string): SubscoreConfig {
  return SUBSCORE_CONFIG[subscoreName as SubscoreName] || {
    label: subscoreName,
    icon: '•',
    color: 'text-gray-500',
  };
}

export function SubscorePill({
  name,
  score,
}: {
  name: string;
  score: number;
}) {
  const config = getSubscoreConfig(name);
  return (
    <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100">
      <span className="text-sm">{config.icon}</span>
      <span className="text-xs font-medium">{score.toFixed(1)}</span>
    </div>
  );
}
