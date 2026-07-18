import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing or malformed authorization token' });
  }

  const token = authHeader.replace(/^Bearer\s+/i, '').trim();

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: Missing or malformed authorization token' });
  }

  if (env.NODE_ENV !== 'production' && token === env.ORGANIZER_API_KEY) {
    req.user = { role: 'organizer', email: 'legacy-admin@local', legacy: true };
    return next();
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });

    if (!decoded?.email || !decoded?.role) {
      return res.status(403).json({ error: 'Forbidden: Invalid authorization token' });
    }

    req.user = decoded;
    return next();
  } catch (error) {
    return res.status(403).json({ error: 'Forbidden: Invalid authorization token' });
  }
};
