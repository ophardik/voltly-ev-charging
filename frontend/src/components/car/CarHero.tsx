import { ChevronRight, Battery, Zap, Gauge } from 'lucide-react';
import { useCar } from '../../context/CarContext';

export default function CarHero() {
  const { car, charge, rangeKm, kwhRemaining, kwhToCharge, setShowCarSelector } = useCar();
  if (!car) return null;

  return (
    <button
      onClick={() => setShowCarSelector(true)}
      className="w-full text-left card p-4 hover:shadow-md transition-shadow"
    >
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-xs font-bold text-teal-700 shrink-0">
          {car.brand.slice(0, 2).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-gray-500">{car.brand}</p>
          <p className="text-sm font-semibold text-gray-900 truncate">{car.model}</p>
        </div>
        <ChevronRight size={16} className="text-gray-400 shrink-0" />
      </div>

      <div className="grid grid-cols-3 gap-2 mt-3">
        {[
          { icon: Battery, label: 'Charge', value: `${charge.currentSoc}%`, sub: `${kwhRemaining} kWh` },
          { icon: Gauge, label: 'Range', value: `${rangeKm} km`, sub: 'left' },
          { icon: Zap, label: 'To fill', value: `${kwhToCharge} kWh`, sub: `→ ${charge.targetSoc}%` },
        ].map((s) => (
          <div key={s.label} className="bg-gray-50 rounded-lg p-2 text-center">
            <s.icon size={13} className="text-teal-600 mx-auto mb-0.5" />
            <p className="text-[10px] text-gray-400">{s.label}</p>
            <p className="text-xs font-semibold text-gray-900">{s.value}</p>
            <p className="text-[9px] text-gray-400">{s.sub}</p>
          </div>
        ))}
      </div>
    </button>
  );
}
