import { Zap } from 'lucide-react';
import { useCar } from '../../context/CarContext';
import type { AppTab } from '../../types/api';

const TITLES: Record<AppTab, string> = {
  discover: 'Find Chargers',
  calculate: 'Charge Estimate',
  compare: 'Compare Prices',
  live: 'Live Status',
  trip: 'Trip Planner',
};

interface AppHeaderProps {
  activeTab: AppTab;
}

export default function AppHeader({ activeTab }: AppHeaderProps) {
  const { car, setShowCarSelector } = useCar();

  return (
    <header className="shrink-0 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center">
          <Zap size={16} className="text-white" fill="white" />
        </div>
        <div>
          <h1 className="text-sm font-bold text-gray-900">{TITLES[activeTab]}</h1>
          {car && (
            <button onClick={() => setShowCarSelector(true)} className="text-xs text-teal-600 hover:underline">
              {car.brand} {car.model}
            </button>
          )}
        </div>
      </div>
      {car && (
        <button
          onClick={() => setShowCarSelector(true)}
          className="text-xs font-medium text-gray-600 bg-gray-100 px-3 py-1.5 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Change EV
        </button>
      )}
    </header>
  );
}
