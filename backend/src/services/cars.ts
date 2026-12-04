import { readJsonFile } from './dataStore';
import { EvCar, ChargeMode } from '../types/config';

export function getAllCars(): EvCar[] {
  return readJsonFile<EvCar[]>('ev-cars.json');
}

export function getCarById(id: string): EvCar | undefined {
  return getAllCars().find((c) => c.id === id);
}

export function getCarBrands(): string[] {
  return [...new Set(getAllCars().map((c) => c.brand))];
}

export function getChargeModesForCar(car: EvCar): ChargeMode[] {
  const modes: ChargeMode[] = [
    {
      id: 'ac',
      label: `Home AC (${car.maxAcKw} kW)`,
      kw: car.maxAcKw,
      isFastCharge: false,
    },
  ];

  const dcKw = Math.min(car.maxDcKw, 60);
  modes.push({
    id: 'dc',
    label: `Public DC (${dcKw} kW)`,
    kw: dcKw,
    isFastCharge: true,
  });

  if (car.maxDcKw > 60) {
    modes.push({
      id: 'ultra',
      label: `Ultra DC (${car.maxDcKw} kW)`,
      kw: car.maxDcKw,
      isFastCharge: true,
    });
  }

  return modes;
}

export function getChargeModesByCarId(carId: string): ChargeMode[] | null {
  const car = getCarById(carId);
  if (!car) return null;
  return getChargeModesForCar(car);
}
