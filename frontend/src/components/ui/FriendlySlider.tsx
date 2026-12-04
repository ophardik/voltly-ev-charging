interface FriendlySliderProps {
  label: string;
  hint?: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  unit?: string;
  subValue?: string;
  accent?: 'volt' | 'gold';
}

export default function FriendlySlider({
  label,
  hint,
  value,
  onChange,
  min = 0,
  max = 100,
  unit = '%',
  subValue,
  accent = 'volt',
}: FriendlySliderProps) {
  const pct = ((value - min) / (max - min)) * 100;
  const valueColor = accent === 'volt' ? 'text-teal-700' : 'text-amber-600';
  const trackColor =
    accent === 'volt'
      ? `linear-gradient(to right, #0d9488 ${pct}%, #e5e7eb ${pct}%)`
      : `linear-gradient(to right, #f59e0b ${pct}%, #e5e7eb ${pct}%)`;

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm font-medium text-gray-900">{label}</p>
          {hint && <p className="text-xs text-gray-500 mt-0.5">{hint}</p>}
        </div>
        <div className="text-right">
          <span className={`text-xl font-bold ${valueColor}`}>{value}{unit}</span>
          {subValue && <p className="text-[11px] text-gray-400">{subValue}</p>}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`slider-volt ${accent === 'gold' ? 'slider-gold' : ''}`}
        style={{ background: trackColor }}
      />
    </div>
  );
}
