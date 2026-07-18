import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(5000),
  GEMINI_API_KEY: z.string().optional(),
  ORGANIZER_API_KEY: z.string().default('dev-admin-secret'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  MONGO_URI: z.string().optional(),
  MONGO_DB_NAME: z.string().default('smartstadium'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters').default('smartstadium-dev-secret'),
  JWT_EXPIRES_IN: z.string().default('1h')
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Environment validation failed:', parsed.error.format());
  process.exit(1);
}

if (parsed.data.NODE_ENV === 'production' && parsed.data.JWT_SECRET === 'smartstadium-dev-secret') {
  console.error('❌ Production requires a non-default JWT_SECRET value.');
  process.exit(1);
}

export const env = parsed.data;
