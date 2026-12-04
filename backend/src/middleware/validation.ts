import { Request, Response, NextFunction } from 'express';

export interface ChargerQuery {
  lat: number;
  lng: number;
  radius: number;
}

export function validateChargerQuery(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const lat = parseFloat(req.query.lat as string);
  const lng = parseFloat(req.query.lng as string);
  const radius = parseFloat(req.query.radius as string) || 10;

  if (isNaN(lat) || lat < -90 || lat > 90) {
    res.status(400).json({
      error: 'Invalid latitude',
      message: 'lat must be a number between -90 and 90',
    });
    return;
  }

  if (isNaN(lng) || lng < -180 || lng > 180) {
    res.status(400).json({
      error: 'Invalid longitude',
      message: 'lng must be a number between -180 and 180',
    });
    return;
  }

  if (isNaN(radius) || radius <= 0 || radius > 100) {
    res.status(400).json({
      error: 'Invalid radius',
      message: 'radius must be a number between 0 and 100 (km)',
    });
    return;
  }

  (req as Request & { chargerQuery: ChargerQuery }).chargerQuery = {
    lat,
    lng,
    radius,
  };

  next();
}
