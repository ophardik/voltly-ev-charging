import { useState, useEffect } from 'react';
import { Clock, Zap, IndianRupee, Home, Building2 } from 'lucide-react';
import ChargePanel from '../car/ChargePanel';
import CarHero from '../car/CarHero';
import { calculateCharging, fetchChargeModes, formatCurrency, formatDuration, type ChargeMode } from '../../api/client';
import { useCar } from '../../context/CarContext';
import type { ChargingCalculation } from '../../types/api';

const MODE_ICONS: Record<string, typeof Home> = {
  ac: Home,
  dc: Building2,
  ultra: Zap,
};

export default function CalculatorView() {
  const { car, charge } = useCar();
  const [modes, setModes] = useState<ChargeMode[]>([]);
  const [mode, setMode] = useState('');
  const [result, setResult] = useState<ChargingCalculation | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!car) return;
    fetchChargeModes(car.id)
      .then((data) => {
        setModes(data);
        setMode((prev) => (data.find((m) => m.id === prev) ? prev : data[0]?.id ?? ''));
      })
      .catch(() => setModes([]));
  }, [car]);

  const selectedMode = modes.find((m) => m.id === mode);
  const chargerKw = selectedMode ? Math.min(selectedMode.kw, car?.maxDcKw ?? 50) : 0;

  useEffect(() => {
    if (!car || !selectedMode || charge.targetSoc <= charge.currentSoc) {
      setResult(null);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await calculateCharging({
          currentSoc: charge.currentSoc,
          targetSoc: charge.targetSoc,
          batteryCapacityKwh: car.usableKwh,
          chargerPowerKw: chargerKw,
          carMaxChargeKw: car.maxDcKw,
          isFastCharge: selectedMode.isFastCharge,
        });
        setResult(data);
      } catch {
        setResult(null);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [car, charge, selectedMode, chargerKw]);

  if (!car) return null;

  return (
    <div className="p-4 space-y-4">
      <CarHero />
      <ChargePanel compact />

      <div className="card p-4">
        <p className="text-sm font-medium text-gray-900 mb-3">Charging at</p>
        <div className="grid grid-cols-3 gap-2">
          {modes.map((m) => {
            const Icon = MODE_ICONS[m.id] ?? Zap;
            return (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`p-3 rounded-xl text-center border transition-colors ${
                  mode === m.id
                    ? 'border-teal-500 bg-teal-50 text-teal-700'
                    : 'border-gray-100 bg-gray-50 text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Icon size={18} className="mx-auto mb-1" />
                <p className="text-xs font-semibold">{m.label.split(' (')[0]}</p>
                <p className="text-[10px] opacity-70">{Math.min(m.kw, car.maxDcKw)} kW</p>
              </button>
            );
          })}
        </div>
      </div>

      {loading && (
        <div className="h-1 bg-gray-200 rounded-full overflow-hidden">
          <div className="h-full bg-teal-500 rounded-full animate-pulse w-1/2" />
        </div>
      )}

      {result && !loading && (
        <div className="grid grid-cols-2 gap-3">
          {[
            { icon: Clock, label: 'Time', value: formatDuration(result.estimatedTimeMinutes) },
            { icon: Zap, label: 'Energy', value: `${result.energyNeededKwh} kWh` },
            { icon: IndianRupee, label: 'Cost', value: formatCurrency(result.estimatedCost) },
            { icon: Zap, label: 'Effective', value: `${result.effectiveChargeKw} kW` },
          ].map((s) => (
            <div key={s.label} className="card p-4">
              <s.icon size={16} className="text-teal-600 mb-2" />
              <p className="text-xs text-gray-500">{s.label}</p>
              <p className="text-lg font-bold text-gray-900 mt-0.5">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {result && (
        <p className="text-xs text-gray-400 text-center">
          Based on {car.model} · {car.usableKwh} kWh · max {car.maxDcKw} kW DC
        </p>
      )}
    </div>
  );
}
