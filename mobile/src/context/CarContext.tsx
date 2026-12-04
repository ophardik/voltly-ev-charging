import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EvCar, getRangeKm, getKwhRemaining, getKwhToCharge } from '@/data/evCars';
import { fetchCars } from '@/api/client';

interface ChargeState {
  currentSoc: number;
  targetSoc: number;
}

interface CarContextValue {
  car: EvCar | null;
  cars: EvCar[];
  brands: string[];
  charge: ChargeState;
  selectCar: (car: EvCar) => void;
  setCurrentSoc: (v: number) => void;
  setTargetSoc: (v: number) => void;
  rangeKm: number;
  kwhRemaining: number;
  kwhToCharge: number;
  ready: boolean;
}

const CarContext = createContext<CarContextValue | null>(null);
const STORAGE_KEY = 'voltly_car';

export function CarProvider({ children }: { children: ReactNode }) {
  const [car, setCar] = useState<EvCar | null>(null);
  const [cars, setCars] = useState<EvCar[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [charge, setCharge] = useState<ChargeState>({ currentSoc: 40, targetSoc: 80 });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetchCars();
        if (!mounted) return;
        setCars(res.data);
        setBrands(res.brands);

        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const data = JSON.parse(raw);
          const found = res.data.find((c) => c.id === data.carId);
          if (found) {
            setCar(found);
            setCharge({ currentSoc: data.currentSoc ?? 40, targetSoc: data.targetSoc ?? 80 });
          }
        }
      } catch {
        /* cars unavailable — screens can show empty state */
      } finally {
        if (mounted) setReady(true);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const persist = useCallback((c: EvCar, ch: ChargeState) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ carId: c.id, ...ch }));
  }, []);

  const selectCar = useCallback((c: EvCar) => {
    setCar(c);
    persist(c, charge);
  }, [charge, persist]);

  const setCurrentSoc = useCallback((v: number) => {
    setCharge((prev) => {
      const next = { ...prev, currentSoc: v };
      if (car) persist(car, next);
      return next;
    });
  }, [car, persist]);

  const setTargetSoc = useCallback((v: number) => {
    setCharge((prev) => {
      const next = { ...prev, targetSoc: v };
      if (car) persist(car, next);
      return next;
    });
  }, [car, persist]);

  return (
    <CarContext.Provider
      value={{
        car,
        cars,
        brands,
        charge,
        selectCar,
        setCurrentSoc,
        setTargetSoc,
        rangeKm: car ? getRangeKm(car, charge.currentSoc) : 0,
        kwhRemaining: car ? getKwhRemaining(car, charge.currentSoc) : 0,
        kwhToCharge: car ? getKwhToCharge(car, charge.currentSoc, charge.targetSoc) : 0,
        ready,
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
