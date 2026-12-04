import FriendlySlider from '../ui/FriendlySlider';
import { useCar } from '../../context/CarContext';
import { getKwhRemaining, getKwhToCharge } from '../../data/evCars';

export default function ChargePanel({ compact = false }: { compact?: boolean }) {
  const { car, charge, setCurrentSoc, setTargetSoc } = useCar();
  if (!car) return null;

  const kwhNow = getKwhRemaining(car, charge.currentSoc);
  const kwhNeed = getKwhToCharge(car, charge.currentSoc, charge.targetSoc);

  return (
    <div className={`card ${compact ? 'p-4 space-y-4' : 'p-5 space-y-5'}`}>
      <FriendlySlider
        label="Current charge"
        hint={`${kwhNow} kWh of ${car.usableKwh} kWh battery`}
        value={charge.currentSoc}
        onChange={setCurrentSoc}
        subValue={`~${Math.round((charge.currentSoc / 100) * car.rangeKm)} km range`}
      />
      <FriendlySlider
        label="Target charge"
        hint={`Need ${kwhNeed} kWh more`}
        value={charge.targetSoc}
        onChange={setTargetSoc}
        accent="gold"
        subValue={`${Math.round((charge.targetSoc / 100) * car.usableKwh)} kWh total`}
      />
    </div>
  );
}
