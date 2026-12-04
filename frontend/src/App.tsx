import { useState, useCallback } from 'react';
import { CarProvider } from './context/CarContext';
import AppHeader from './components/layout/AppHeader';
import BottomNav from './components/layout/BottomNav';
import CarSelector from './components/car/CarSelector';
import DiscoverView from './components/discover/DiscoverView';
import CalculatorView from './components/calculator/CalculatorView';
import CompareView from './components/compare/CompareView';
import LiveView from './components/live/LiveView';
import TripView from './components/trip/TripView';
import { useGeolocation } from './hooks/useGeolocation';
import { useAppConfig } from './hooks/useAppConfig';
import type { AppTab } from './types/api';
import type { Coordinates } from './types/charger';

function AppContent() {
  const [activeTab, setActiveTab] = useState<AppTab>('discover');
  const [location, setLocation] = useState<Coordinates | null>(null);
  const { defaultLocation, popularCities, ready } = useAppConfig();

  const handleLocationFound = useCallback((coords: Coordinates) => {
    setLocation(coords);
  }, []);

  useGeolocation({
    onLocationFound: handleLocationFound,
    autoRequest: ready,
    fallbackLocation: defaultLocation,
  });

  if (!ready) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-100 text-gray-500 text-sm">
        Loading Voltly...
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-100">
      <CarSelector />

      {activeTab !== 'discover' && <AppHeader activeTab={activeTab} />}

      <main className="flex-1 min-h-0 overflow-hidden pb-20">
        {activeTab === 'discover' && (
          <DiscoverView
            location={location}
            onLocationChange={setLocation}
            popularCities={popularCities}
            defaultLocation={defaultLocation}
          />
        )}
        {activeTab === 'calculate' && (
          <div className="h-full overflow-y-auto"><CalculatorView /></div>
        )}
        {activeTab === 'compare' && (
          <div className="h-full overflow-y-auto"><CompareView location={location} defaultLocation={defaultLocation} /></div>
        )}
        {activeTab === 'live' && (
          <div className="h-full overflow-y-auto"><LiveView location={location} defaultLocation={defaultLocation} /></div>
        )}
        {activeTab === 'trip' && (
          <div className="h-full overflow-y-auto"><TripView location={location} popularCities={popularCities} defaultLocation={defaultLocation} /></div>
        )}
      </main>

      <BottomNav active={activeTab} onChange={setActiveTab} />
    </div>
  );
}

export default function App() {
  return (
    <CarProvider>
      <AppContent />
    </CarProvider>
  );
}
