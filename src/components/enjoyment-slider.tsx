'use client';

/**
 * EnjoymentSlider: red→yellow→green gradient slider for self-reported
 * enjoyment, rated 0-10 in 0.5 steps.
 */

interface EnjoymentSliderProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

const GRADIENT =
  'linear-gradient(to right, hsl(0,70%,50%) 0%, hsl(60,70%,50%) 50%, hsl(140,70%,38%) 100%)';

function label(score: number) {
  if (score <= 2) return 'Hated it';
  if (score <= 4) return 'Meh';
  if (score <= 6) return 'It was fine';
  if (score <= 8) return 'Really liked it';
  return 'Loved it';
}

export function EnjoymentSlider({
  value,
  onChange,
  disabled,
}: EnjoymentSliderProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <span className="text-base font-semibold text-slate-900">
          {value.toFixed(1)} / 10
        </span>
        <span className="text-sm text-slate-600">{label(value)}</span>
      </div>
      <input
        type="range"
        min={0}
        max={10}
        step={0.5}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="enjoyment-slider w-full"
        style={
          {
            // CSS custom prop drives the gradient track
            '--track-gradient': GRADIENT,
          } as React.CSSProperties
        }
      />
      <div className="flex justify-between text-xs text-slate-500 mt-1">
        <span>0 — Hated it</span>
        <span>10 — Loved it</span>
      </div>
      <style jsx>{`
        .enjoyment-slider {
          appearance: none;
          -webkit-appearance: none;
          height: 14px;
          border-radius: 9999px;
          background: var(--track-gradient);
          outline: none;
          cursor: ${disabled ? 'not-allowed' : 'pointer'};
          opacity: ${disabled ? 0.6 : 1};
        }
        .enjoyment-slider::-webkit-slider-thumb {
          appearance: none;
          -webkit-appearance: none;
          width: 26px;
          height: 26px;
          border-radius: 9999px;
          background: white;
          border: 3px solid #1e293b;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15);
          cursor: ${disabled ? 'not-allowed' : 'pointer'};
        }
        .enjoyment-slider::-moz-range-thumb {
          width: 26px;
          height: 26px;
          border-radius: 9999px;
          background: white;
          border: 3px solid #1e293b;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15);
          cursor: ${disabled ? 'not-allowed' : 'pointer'};
        }
        .enjoyment-slider::-moz-range-track {
          height: 14px;
          border-radius: 9999px;
          background: var(--track-gradient);
        }
      `}</style>
    </div>
  );
}
