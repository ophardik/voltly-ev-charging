import { Router, Request, Response } from 'express';
import { fetchNearbyChargers } from '../services/openChargeMap';
import { enrichChargers } from '../services/chargerEnrichment';
import { filterCompatibleChargers } from '../services/compatibility';
import { rankPanicStations } from '../services/panicMode';
import { getCarById } from '../services/cars';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  const lat = parseFloat(req.query.lat as string);
  const lng = parseFloat(req.query.lng as string);
  const radius = parseFloat((req.query.radius as string) || '25');
  const currentSoc = parseFloat((req.query.currentSoc as string) || '15');
  const carId = (req.query.carId as string) || 'tata-nexon-ev';
  const compatibleOnly = req.query.compatibleOnly !== 'false';

  if (isNaN(lat) || isNaN(lng) || isNaN(currentSoc)) {
    res.status(400).json({ error: 'lat, lng, and currentSoc are required' });
    return;
  }

  const car = getCarById(carId);
  if (!car) {
    res.status(400).json({ error: 'Unknown carId' });
    return;
  }

  try {
    let chargers = await fetchNearbyChargers(lat, lng, radius);
    if (compatibleOnly) {
      chargers = filterCompatibleChargers(
        chargers,
        car.connector,
        car.maxDcKw,
        car.maxAcKw,
        true
      );
    }

    const enriched = enrichChargers(chargers, {
      carConnector: car.connector,
      carMaxDcKw: car.maxDcKw,
      carMaxAcKw: car.maxAcKw,
    });

    const ranked = rankPanicStations(enriched, {
      lat,
      lng,
      currentSoc,
      batteryCapacityKwh: car.usableKwh,
      efficiencyKwhPer100km: car.efficiencyKwhPer100km,
      carConnector: car.connector,
      carMaxDcKw: car.maxDcKw,
      carMaxAcKw: car.maxAcKw,
    });

    res.json({
      success: true,
      count: ranked.length,
      disclaimer: 'Estimates only. Verify station status before driving.',
      data: ranked.slice(0, 15),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Panic search failed';
    res.status(502).json({ error: message });
  }
});

export default router;
