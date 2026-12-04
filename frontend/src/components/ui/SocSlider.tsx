import { motion } from 'framer-motion';

interface SocSliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  accent?: 'volt' | 'gold';
}

export default function SocSlider({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  accent = 'volt',
}: SocSliderProps) {
  const accentColor = accent === 'volt' ? 'text-volt-400' : 'text-gold';

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-sm text-surface-muted">{label}</span>
        <motion.span
          key={value}
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          className={`text-sm font-semibold ${accentColor}`}
        >
          {value}%
        </motion.span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </div>
  );
}
