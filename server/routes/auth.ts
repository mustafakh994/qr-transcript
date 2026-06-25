import { Router } from 'express';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signToken,
} from '../auth.js';
import {
  ensureDefaultUser,
  findUserById,
  findUserByUsername,
  verifyPassword,
} from '../db.js';

const router = Router();

router.post('/login', (req, res) => {
  ensureDefaultUser();

  const username = String(req.body?.username ?? '').trim();
  const password = String(req.body?.password ?? '');

  if (!username || !password) {
    res.status(400).json({ error: 'يرجى إدخال اسم المستخدم وكلمة المرور' });
    return;
  }

  const user = findUserByUsername(username);
  if (!user || !verifyPassword(user, password)) {
    res.status(401).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
    return;
  }

  const token = signToken({ userId: user.id, username: user.username });
  setAuthCookie(res, token);

  res.json({
    userId: user.id,
    username: user.username,
  });
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  const user = findUserById(req.user!.userId);
  if (!user) {
    clearAuthCookie(res);
    res.status(401).json({ error: 'المستخدم غير موجود' });
    return;
  }

  res.json({
    userId: user.id,
    username: user.username,
  });
});

export default router;
