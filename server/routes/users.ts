import { Router } from 'express';
import { requireAuth } from '../auth.js';
import {
  createUser,
  deleteUser,
  listUsers,
  updateUserPassword,
} from '../db.js';

const router = Router();

router.use(requireAuth);

router.get('/', (_req, res) => {
  res.json(listUsers());
});

router.post('/', (req, res) => {
  const username = String(req.body?.username ?? '');
  const password = String(req.body?.password ?? '');
  const result = createUser(username, password);

  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }

  res.status(201).json(result.user);
});

router.delete('/:id', (req, res) => {
  const result = deleteUser(req.params.id);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json({ ok: true });
});

router.patch('/:id/password', (req, res) => {
  const password = String(req.body?.password ?? '');
  const result = updateUserPassword(req.params.id, password);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json({ ok: true });
});

export default router;
