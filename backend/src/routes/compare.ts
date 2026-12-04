import { Router, Request, Response } from 'express';
import { fetchNearbyChargers } from '../services/openChargeMap';
import { compareChargingCosts } from '../services/charging';
import { filterCompatibleChargers } from '../services/compatibility';
import { getHonestAvailability } from '../services/honestAvailability';
import { resolveOperator } from '../services/operators';

const router = Router();

router.post('/', async (req: Request, res: Response) => {
  const {
    lat,
    lng,
    radius,
    currentSoc,
    targetSoc,
    batteryCapacityKwh,
    carMaxChargeKw,
    carMaxAcKw,
    carConnector,
    compatibleOnly,
  } = req.body as {
    lat?: number;
    lng?: number;
    radius?: number;
    currentSoc?: number;
    targetSoc?: number;
    batteryCapacityKwh?: number;
    carMaxChargeKw?: number;
    carMaxAcKw?: number;
    carConnector?: string;
    compatibleOnly?: boolean;
  };

  if (
    lat === undefined ||
    lng === undefined ||
    currentSoc === undefined ||
    targetSoc === undefined ||
    batteryCapacityKwh === undefined
  ) {
    res.status(400).json({
      error: 'lat, lng, currentSoc, targetSoc, and batteryCapacityKwh are required',
    });
    return;
  }

  try {
    let chargers = await fetchNearbyChargers(lat, lng, radius ?? 15);

    if (compatibleOnly !== false && carConnector) {
      chargers = filterCompatibleChargers(
        chargers,
        carConnector,
        carMaxChargeKw ?? 150,
        carMaxAcKw ?? 7.2,
        true
      );
    }

    const comparison = compareChargingCosts(
      chargers,
      currentSoc,
      targetSoc,
      batteryCapacityKwh,
      carMaxChargeKw ?? 150,
      (id) => {
        const charger = chargers.find((c) => c.id === id);
        if (!charger) return { availablePorts: 0, totalPorts: 0 };
        const avail = getHonestAvailability(charger);
        return {
          availablePorts: avail.availablePorts ?? 0,
          totalPorts: avail.totalPorts,
        };
      }
    );

    const data = comparison.slice(0, 20).map((item) => ({
      ...item,
      operatorGuide: resolveOperator(item.operator),
      pricingSource: 'estimated' as const,
      disclaimer: 'Estimated cost — confirm tariff in operator app',
    }));

    res.json({
      success: true,
      count: data.length,
      disclaimer: 'Lowest estimated price — not live operator billing',
      data,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Comparison failed';
    res.status(502).json({ error: message });
  }
});

export default router;
