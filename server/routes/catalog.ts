import { Router } from 'express';
import { requireAuth } from '../auth.js';
import { getCatalog, saveCatalog } from '../db.js';
import type { CourseCatalog } from '../types.js';

const router = Router();

router.use(requireAuth);

router.get('/', (_req, res) => {
  res.json(getCatalog());
});

router.put('/', (req, res) => {
  const body = req.body as CourseCatalog;
  if (!body || !Array.isArray(body.faculties)) {
    res.status(400).json({ error: 'صيغة الكتالوج غير صالحة' });
    return;
  }

  const saved = saveCatalog(body);
  res.json(saved);
});

export default router;
