import { MapPin, Calculator, BarChart3, Radio, Route } from 'lucide-react';
import type { AppTab } from '../../types/api';

const TABS: { id: AppTab; label: string; icon: typeof MapPin }[] = [
  { id: 'discover', label: 'Map', icon: MapPin },
  { id: 'calculate', label: 'Charge', icon: Calculator },
  { id: 'compare', label: 'Compare', icon: BarChart3 },
  { id: 'live', label: 'Live', icon: Radio },
  { id: 'trip', label: 'Trip', icon: Route },
];

interface BottomNavProps {
  active: AppTab;
  onChange: (tab: AppTab) => void;
}

export default function BottomNav({ active, onChange }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 safe-area-bottom">
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={`relative flex flex-col items-center gap-0.5 py-2.5 px-3 min-w-[56px] transition-colors ${
                isActive ? 'text-teal-600' : 'text-gray-400'
              }`}
            >
              <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[10px] font-semibold">{tab.label}</span>
              {isActive && (
                <span className="absolute bottom-1 w-1 h-1 rounded-full bg-teal-600" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
