import { Router, Request, Response } from 'express';
import { fetchNearbyChargers } from '../services/openChargeMap';
import { enrichCharger } from '../services/chargerEnrichment';
import { getHonestAvailability } from '../services/honestAvailability';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  const lat = parseFloat(req.query.lat as string);
  const lng = parseFloat(req.query.lng as string);
  const radius = parseFloat((req.query.radius as string) || '10');

  if (isNaN(lat) || isNaN(lng)) {
    res.status(400).json({ error: 'lat and lng are required' });
    return;
  }

  try {
    const chargers = await fetchNearbyChargers(lat, lng, radius);
    const data = chargers.map((charger) => {
      const enriched = enrichCharger(charger);
      const availability = enriched.availability;

      return {
        chargerId: charger.id,
        name: charger.name,
        operator: charger.operator,
        operatorGuide: enriched.operatorGuide,
        latitude: charger.latitude,
        longitude: charger.longitude,
        distanceKm: charger.distanceKm,
        powerKw: charger.powerKw,
        isFastCharge: charger.isFastCharge,
        siteStatus: availability.siteStatus,
        source: availability.source,
        portAvailabilityKnown: availability.portAvailabilityKnown,
        availablePorts: availability.availablePorts,
        totalPorts: availability.totalPorts,
        message: availability.message,
        lastUpdated: availability.lastUpdated,
        community: availability.community,
        disclaimer: 'Community and site status only — not live operator port data unless marked.',
      };
    });

    res.json({ success: true, count: data.length, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Availability fetch failed';
    res.status(502).json({ error: message });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  const chargerId = parseInt(String(req.params.id), 10);
  const lat = parseFloat(req.query.lat as string);
  const lng = parseFloat(req.query.lng as string);

  if (isNaN(chargerId) || isNaN(lat) || isNaN(lng)) {
    res.status(400).json({ error: 'Valid id, lat, and lng are required' });
    return;
  }

  try {
    const chargers = await fetchNearbyChargers(lat, lng, 50);
    const charger = chargers.find((c) => c.id === chargerId);

    if (!charger) {
      res.status(404).json({ error: 'Charger not found' });
      return;
    }

    const enriched = enrichCharger(charger);
    res.json({
      success: true,
      data: {
        charger: enriched,
        availability: getHonestAvailability(charger),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Availability fetch failed';
    res.status(502).json({ error: message });
  }
});

export default router;
