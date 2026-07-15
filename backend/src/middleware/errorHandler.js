import { env } from '../config/env.js';

export const errorHandler = (err, req, res, next) => {
  console.error('❌ Error caught by handler:', err);

  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  res.status(status).json({
    error: env.NODE_ENV === 'production' && status === 500
      ? 'An unexpected error occurred on the server.'
      : message,
    ...(env.NODE_ENV !== 'production' && { stack: err.stack })
  });
};
