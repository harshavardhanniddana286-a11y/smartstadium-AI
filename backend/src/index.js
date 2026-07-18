import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import stadiumRouter from './routes/stadium.js';
import aiRouter from './routes/ai.js';
import authRouter from './routes/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import { initializeRepository } from './services/stadiumRepository.js';

export const app = express();
const PORT = env.PORT;

app.disable('x-powered-by');

// 1. Basic HTTP Security headers
app.use(helmet({
  crossOriginResourcePolicy: false,
  contentSecurityPolicy: false
}));

// 2. CORS configuration
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
  : ['http://localhost:5173', 'http://127.0.0.1:5173'];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or server-to-server)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) === -1) {
      const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  credentials: true
}));

// 3. Request parsers
app.use(express.json({ limit: '1mb' }));

// 4. Rate Limiting
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests from this IP, please try again later.' }
});

const aiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 15, // Limit each IP to 15 AI requests per minute
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many AI requests. Please wait a minute before querying again.' }
});

app.use('/api/', generalLimiter);
app.use('/api/ai/', aiLimiter);

// 5. Routes
app.use('/api/auth', authRouter);
app.use('/api/stadium', stadiumRouter);
app.use('/api/ai', aiRouter);

// Base route health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', environment: env.NODE_ENV });
});

// 6. Global Error Handler
app.use(errorHandler);

// Start Server
async function startServer() {
  await initializeRepository();
  app.listen(PORT, () => {
    console.log(`SmartStadium AI backend listening on port ${PORT} in ${env.NODE_ENV} mode.`);
  });
}

if (env.NODE_ENV !== 'test') {
  startServer();
}
