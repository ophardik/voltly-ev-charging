import { Router, Request, Response } from 'express';
import { getAllCars, getCarById, getCarBrands, getChargeModesByCarId } from '../services/cars';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  const cars = getAllCars();
  res.json({ success: true, count: cars.length, brands: getCarBrands(), data: cars });
});

router.get('/brands', (_req: Request, res: Response) => {
  res.json({ success: true, data: getCarBrands() });
});

router.get('/:id/charge-modes', (req: Request, res: Response) => {
  const modes = getChargeModesByCarId(String(req.params.id));
  if (!modes) {
    res.status(404).json({ error: 'Car not found' });
    return;
  }
  res.json({ success: true, data: modes });
});

router.get('/:id', (req: Request, res: Response) => {
  const car = getCarById(String(req.params.id));
  if (!car) {
    res.status(404).json({ error: 'Car not found' });
    return;
  }
  res.json({ success: true, data: car });
});

export default router;
