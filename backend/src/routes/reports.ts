import { Router, Request, Response } from 'express';
import { getReportRepository, summarizeReports } from '../repositories/reportRepository';
import { CommunityReportType } from '../types/enriched';

const router = Router();
const VALID_TYPES: CommunityReportType[] = [
  'available',
  'busy',
  'closed',
  'wrong_location',
  'working',
];

router.get('/charger/:chargerId', (req: Request, res: Response) => {
  const chargerId = parseInt(String(req.params.chargerId), 10);
  if (isNaN(chargerId)) {
    res.status(400).json({ error: 'Valid chargerId is required' });
    return;
  }

  const repo = getReportRepository();
  const reports = repo.findByChargerId(chargerId);
  res.json({
    success: true,
    summary: summarizeReports(reports),
    data: reports,
  });
});

router.get('/recent', (_req: Request, res: Response) => {
  const repo = getReportRepository();
  const reports = repo.findRecent(30);
  res.json({ success: true, count: reports.length, data: reports });
});

router.post('/', (req: Request, res: Response) => {
  const { chargerId, type, note, directionHint, lat, lng } = req.body as {
    chargerId?: number;
    type?: CommunityReportType;
    note?: string;
    directionHint?: string;
    lat?: number;
    lng?: number;
  };

  if (chargerId === undefined || !type) {
    res.status(400).json({ error: 'chargerId and type are required' });
    return;
  }

  if (!VALID_TYPES.includes(type)) {
    res.status(400).json({ error: `type must be one of: ${VALID_TYPES.join(', ')}` });
    return;
  }

  const repo = getReportRepository();
  const report = repo.create({
    chargerId,
    type,
    note: note?.trim().slice(0, 280),
    directionHint: directionHint?.trim().slice(0, 120),
    lat,
    lng,
  });

  res.status(201).json({
    success: true,
    data: report,
    summary: summarizeReports(repo.findByChargerId(chargerId)),
  });
});

export default router;
