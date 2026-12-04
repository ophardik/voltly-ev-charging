import { Router, Request, Response } from 'express';
import { calculateCharging } from '../services/charging';
import { getChargerPricing } from '../services/pricing';

const router = Router();

router.post('/', (req: Request, res: Response) => {
  const {
    currentSoc,
    targetSoc,
    batteryCapacityKwh,
    chargerPowerKw,
    carMaxChargeKw,
    operator,
    isFastCharge,
  } = req.body as {
    currentSoc?: number;
    targetSoc?: number;
    batteryCapacityKwh?: number;
    chargerPowerKw?: number;
    carMaxChargeKw?: number;
    operator?: string;
    isFastCharge?: boolean;
  };

  if (
    currentSoc === undefined ||
    targetSoc === undefined ||
    batteryCapacityKwh === undefined
  ) {
    res.status(400).json({ error: 'currentSoc, targetSoc, and batteryCapacityKwh are required' });
    return;
  }

  if (currentSoc < 0 || currentSoc > 100 || targetSoc < 0 || targetSoc > 100) {
    res.status(400).json({ error: 'SOC values must be between 0 and 100' });
    return;
  }

  if (targetSoc <= currentSoc) {
    res.status(400).json({ error: 'targetSoc must be greater than currentSoc' });
    return;
  }

  const pricing = getChargerPricing(operator ?? '', isFastCharge ?? true);
  const powerKw = chargerPowerKw ?? 50;

  const result = calculateCharging(
    currentSoc,
    targetSoc,
    batteryCapacityKwh,
    powerKw,
    pricing.perKwh,
    pricing.sessionFee,
    carMaxChargeKw
  );

  res.json({ success: true, data: result });
});

export default router;
