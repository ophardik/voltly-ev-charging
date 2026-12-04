import { motion } from 'framer-motion';

interface Battery3DProps {
  currentSoc: number;
  targetSoc?: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export default function Battery3D({
  currentSoc,
  targetSoc,
  size = 'md',
  showLabel = true,
}: Battery3DProps) {
  const dimensions = {
    sm: { w: 72, h: 120, cap: 10 },
    md: { w: 96, h: 160, cap: 14 },
    lg: { w: 110, h: 200, cap: 18 },
  }[size];

  const fillPercent = Math.min(100, Math.max(0, currentSoc));
  const targetLine = targetSoc !== undefined ? targetSoc : null;

  const fillColor =
    fillPercent > 60
      ? 'from-emerald-300 via-teal-400 to-teal-600'
      : fillPercent > 25
        ? 'from-amber-200 via-yellow-400 to-amber-500'
        : 'from-red-300 via-red-400 to-red-600';

  return (
    <div className="perspective-container flex flex-col items-center">
      <motion.div
        className="relative animate-float-slow"
        style={{ transformStyle: 'preserve-3d' }}
      >
        <div
          className="mx-auto rounded-t-lg bg-white/10"
          style={{ width: dimensions.w * 0.38, height: dimensions.cap }}
        />

        <div
          className="relative rounded-3xl border border-white/15 bg-white/5 overflow-hidden"
          style={{
            width: dimensions.w,
            height: dimensions.h,
            boxShadow: '0 30px 80px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)',
          }}
        >
          <motion.div
            className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t ${fillColor}`}
            animate={{ height: `${fillPercent}%` }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            style={{ boxShadow: '0 0 40px rgba(45, 212, 191, 0.25)' }}
          />

          <motion.div
            className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-transparent"
            animate={{ opacity: [0.5, 0.8, 0.5] }}
            transition={{ duration: 4, repeat: Infinity }}
          />

          {targetLine !== null && (
            <motion.div
              className="absolute left-2 right-2 border-t-2 border-dashed border-white/50"
              style={{ bottom: `${targetLine}%` }}
              initial={{ opacity: 0, scaleX: 0 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ delay: 0.3, duration: 0.5 }}
            />
          )}

          {showLabel && (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <motion.span
                className="font-display font-bold text-white"
                style={{ fontSize: size === 'lg' ? 32 : size === 'md' ? 24 : 18, textShadow: '0 2px 20px rgba(0,0,0,0.5)' }}
                key={fillPercent}
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              >
                {Math.round(fillPercent)}%
              </motion.span>
              {targetLine !== null && (
                <span className="text-[10px] text-white/60 mt-1">→ {targetSoc}%</span>
              )}
            </div>
          )}
        </div>

        <motion.div
          className="mx-auto mt-4 rounded-full bg-black/40 blur-xl"
          style={{ width: dimensions.w * 0.7, height: 10 }}
          animate={{ scaleX: [0.9, 1, 0.9], opacity: [0.4, 0.6, 0.4] }}
          transition={{ duration: 4, repeat: Infinity }}
        />
      </motion.div>
    </div>
  );
}
