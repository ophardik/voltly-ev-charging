import { Router, Request, Response } from 'express';
import { validateChargerQuery, ChargerQuery } from '../middleware/validation';
import { fetchNearbyChargers } from '../services/openChargeMap';
import { enrichChargers } from '../services/chargerEnrichment';
import { filterCompatibleChargers } from '../services/compatibility';
import { getCarById } from '../services/cars';

const router = Router();

type ValidatedRequest = Request & { chargerQuery: ChargerQuery };

router.get('/', validateChargerQuery, async (req: Request, res: Response) => {
  const { lat, lng, radius } = (req as ValidatedRequest).chargerQuery;
  const carId = req.query.carId as string | undefined;
  const compatibleOnly = req.query.compatibleOnly === 'true';

  try {
    let chargers = await fetchNearbyChargers(lat, lng, radius);

    let enrichmentOptions = {};
    if (carId) {
      const car = getCarById(carId);
      if (car) {
        enrichmentOptions = {
          carConnector: car.connector,
          carMaxDcKw: car.maxDcKw,
          carMaxAcKw: car.maxAcKw,
        };
        if (compatibleOnly) {
          chargers = filterCompatibleChargers(
            chargers,
            car.connector,
            car.maxDcKw,
            car.maxAcKw,
            true
          );
        }
      }
    }

    const data = enrichChargers(chargers, enrichmentOptions);

    res.json({
      success: true,
      count: data.length,
      disclaimer: 'Station data from Open Charge Map. Prices and port availability are estimates unless marked community verified.',
      data,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to fetch chargers';
    console.error('Charger fetch error:', message);
    res.status(502).json({
      error: 'Upstream API error',
      message,
    });
  }
});

export default router;
