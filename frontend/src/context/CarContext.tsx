import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { EvCar, getKwhRemaining, getRangeKm, getKwhToCharge } from '../data/evCars';
import { fetchCars } from '../api/client';

export interface ChargeState {
  currentSoc: number;
  targetSoc: number;
}

interface CarContextValue {
  car: EvCar | null;
  cars: EvCar[];
  brands: string[];
  charge: ChargeState;
  hasCar: boolean;
  showCarSelector: boolean;
  setShowCarSelector: (show: boolean) => void;
  selectCar: (car: EvCar) => void;
  setCurrentSoc: (soc: number) => void;
  setTargetSoc: (soc: number) => void;
  rangeKm: number;
  kwhRemaining: number;
  kwhToCharge: number;
}

const STORAGE_KEY = 'voltly-car-profile';

const CarContext = createContext<CarContextValue | null>(null);

interface StoredProfile {
  carId: string;
  currentSoc: number;
  targetSoc: number;
}

export function CarProvider({ children }: { children: ReactNode }) {
  const [car, setCar] = useState<EvCar | null>(null);
  const [cars, setCars] = useState<EvCar[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [charge, setCharge] = useState<ChargeState>({ currentSoc: 40, targetSoc: 80 });
  const [showCarSelector, setShowCarSelector] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetchCars();
        if (!mounted) return;
        setCars(res.data);
        setBrands(res.brands);

        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const profile = JSON.parse(raw) as StoredProfile;
            const found = res.data.find((c) => c.id === profile.carId);
            if (found) {
              setCar(found);
              setCharge({
                currentSoc: profile.currentSoc ?? 40,
                targetSoc: profile.targetSoc ?? 80,
              });
            } else {
              setShowCarSelector(true);
            }
          } else {
            setShowCarSelector(true);
          }
        } catch {
          setShowCarSelector(true);
        }
      } catch {
        setShowCarSelector(true);
      } finally {
        if (mounted) setLoaded(true);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const persist = useCallback((c: EvCar, ch: ChargeState) => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ carId: c.id, currentSoc: ch.currentSoc, targetSoc: ch.targetSoc })
    );
  }, []);

  const selectCar = useCallback(
    (selected: EvCar) => {
      setCar(selected);
      setShowCarSelector(false);
      setCharge((prev) => {
        persist(selected, prev);
        return prev;
      });
    },
    [persist]
  );

  const setCurrentSoc = useCallback(
    (soc: number) => {
      setCharge((prev) => {
        const next = { ...prev, currentSoc: soc };
        if (car) persist(car, next);
        return next;
      });
    },
    [car, persist]
  );

  const setTargetSoc = useCallback(
    (soc: number) => {
      setCharge((prev) => {
        const next = { ...prev, targetSoc: soc };
        if (car) persist(car, next);
        return next;
      });
    },
    [car, persist]
  );

  const rangeKm = car ? getRangeKm(car, charge.currentSoc) : 0;
  const kwhRemaining = car ? getKwhRemaining(car, charge.currentSoc) : 0;
  const kwhToCharge = car ? getKwhToCharge(car, charge.currentSoc, charge.targetSoc) : 0;

  if (!loaded) return null;

  return (
    <CarContext.Provider
      value={{
        car,
        cars,
        brands,
        charge,
        hasCar: car !== null,
        showCarSelector,
        setShowCarSelector,
        selectCar,
        setCurrentSoc,
        setTargetSoc,
        rangeKm,
        kwhRemaining,
        kwhToCharge,
      }}
    >
      {children}
    </CarContext.Provider>
  );
}

export function useCar() {
  const ctx = useContext(CarContext);
  if (!ctx) throw new Error('useCar must be used within CarProvider');
  return ctx;
}
