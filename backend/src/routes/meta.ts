import { Router, Request, Response } from 'express';
import { geocodeQuery, getDefaultLocation, getPopularCities } from '../services/geocoding';
import { getAllOperatorPricing } from '../services/pricing';

const router = Router();

router.get('/cities', (_req: Request, res: Response) => {
  res.json({
    success: true,
    default: getDefaultLocation(),
    popular: getPopularCities(),
  });
});

router.get('/geocode', async (req: Request, res: Response) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    res.status(400).json({ error: 'Query parameter q is required' });
    return;
  }

  try {
    const result = await geocodeQuery(q);
    if (!result) {
      res.status(404).json({ error: 'Location not found', query: q });
      return;
    }
    res.json({
      success: true,
      data: {
        lat: result.lat,
        lng: result.lng,
        displayName: result.name,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Geocoding failed';
    res.status(502).json({ error: message });
  }
});

router.get('/pricing', (_req: Request, res: Response) => {
  res.json({ success: true, data: getAllOperatorPricing() });
});

router.get('/default-location', (_req: Request, res: Response) => {
  res.json({ success: true, data: getDefaultLocation() });
});

export default router;
