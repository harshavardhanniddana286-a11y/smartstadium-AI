import { env } from '../config/env.js';

export const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing or malformed authorization token' });
  }

  const token = authHeader.split(' ')[1];
  
  if (token !== env.ORGANIZER_API_KEY) {
    return res.status(403).json({ error: 'Forbidden: Invalid authorization token' });
  }

  next();
};
