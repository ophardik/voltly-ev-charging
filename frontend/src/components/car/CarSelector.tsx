import { useState, useMemo } from 'react';
import { Search, X, Check, Battery, Zap, Gauge } from 'lucide-react';
import type { EvCar } from '../../data/evCars';
import { useCar } from '../../context/CarContext';

export default function CarSelector() {
  const { showCarSelector, setShowCarSelector, selectCar, car, cars, brands } = useCar();
  const [search, setSearch] = useState('');
  const [brand, setBrand] = useState<string | null>(null);
  const [preview, setPreview] = useState<EvCar | null>(null);

  const filtered = useMemo(() => {
    return cars.filter((c) => {
      if (brand && c.brand !== brand) return false;
      if (!search) return true;
      const q = search.toLowerCase();
      return c.brand.toLowerCase().includes(q) || c.model.toLowerCase().includes(q);
    });
  }, [search, brand, cars]);

  const handleSelect = (c: EvCar) => {
    selectCar(c);
    setPreview(null);
    setSearch('');
  };

  if (!showCarSelector) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
      <div
        className="absolute inset-0 bg-black/50"
        onClick={() => car && setShowCarSelector(false)}
      />

      <div className="relative w-full max-w-lg max-h-[92vh] bg-white rounded-t-2xl sm:rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        <div className="p-5 border-b border-gray-100 shrink-0">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-lg font-bold text-gray-900">
              {car ? 'Change your EV' : 'Select your EV'}
            </h2>
            {car && (
              <button onClick={() => setShowCarSelector(false)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
                <X size={18} />
              </button>
            )}
          </div>
          <p className="text-sm text-gray-500">
            Indian EV models only — used for charge time, cost & range
          </p>

          <div className="relative mt-4">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Tata, Mahindra, MG, BYD..."
              className="w-full pl-9 pr-4 py-3 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              autoFocus
            />
          </div>

          <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
            <button
              onClick={() => setBrand(null)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium ${
                !brand ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              All
            </button>
            {brands.map((b) => (
              <button
                key={b}
                onClick={() => setBrand(b)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium ${
                  brand === b ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filtered.map((c) => (
            <button
              key={c.id}
              onClick={() => setPreview(c)}
              className={`w-full flex items-center gap-3 p-3.5 rounded-xl text-left border transition-colors ${
                preview?.id === c.id
                  ? 'border-teal-500 bg-teal-50'
                  : 'border-gray-100 bg-gray-50 hover:bg-gray-100'
              }`}
            >
              <div className="w-10 h-10 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-xs font-bold text-teal-700 shrink-0">
                {c.brand.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{c.model}</p>
                <p className="text-xs text-gray-500">{c.brand} · {c.segment}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs font-semibold text-teal-700">{c.usableKwh} kWh</p>
                <p className="text-[10px] text-gray-400">{c.rangeKm} km ARAI</p>
              </div>
            </button>
          ))}
        </div>

        {preview && (
          <div className="shrink-0 p-4 border-t border-gray-100 bg-gray-50">
            <div className="grid grid-cols-3 gap-2 mb-4">
              {[
                { icon: Battery, label: 'Battery', value: `${preview.usableKwh} kWh` },
                { icon: Zap, label: 'DC Fast', value: `${preview.maxDcKw} kW` },
                { icon: Gauge, label: 'Efficiency', value: `${preview.efficiencyKwhPer100km} kWh/100km` },
              ].map((s) => (
                <div key={s.label} className="text-center p-2 rounded-lg bg-white border border-gray-100">
                  <s.icon size={14} className="text-teal-600 mx-auto mb-1" />
                  <p className="text-[10px] text-gray-400">{s.label}</p>
                  <p className="text-xs font-semibold text-gray-900">{s.value}</p>
                </div>
              ))}
            </div>
            <button
              onClick={() => handleSelect(preview)}
              className="btn-primary flex items-center justify-center gap-2"
            >
              <Check size={18} />
              Select {preview.model}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
