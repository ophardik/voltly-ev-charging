import { Router, Request, Response } from 'express';
import { getAllPlaybooks, getPlaybookById } from '../services/playbooks';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  res.json({ success: true, data: getAllPlaybooks() });
});

router.get('/:id', (req: Request, res: Response) => {
  const id = String(req.params.id);
  const playbook = getPlaybookById(id);
  if (!playbook) {
    res.status(404).json({ error: 'Playbook not found' });
    return;
  }
  res.json({ success: true, data: playbook });
});

export default router;
