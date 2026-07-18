import { z } from 'zod';

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({
      error: 'Validation failed',
      details: result.error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message
      }))
    });
  }
  req.body = result.data;
  next();
};

const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/, 'Password must include uppercase, lowercase, number, and symbol');

export const crowdUpdateSchema = z.object({
  id: z.string().min(1, 'Section ID is required'),
  current: z.number().int().nonnegative('Occupancy must be a non-negative integer')
});

export const lostFoundSchema = z.object({
  item: z.string().min(2, 'Item name must be at least 2 characters').max(100),
  category: z.enum(['Valuables', 'Electronics', 'Memorabilia', 'Keys/Cards']),
  description: z.string().min(5, 'Description must be at least 5 characters').max(500),
  reporterType: z.enum(['fan', 'volunteer']).default('fan'),
  contact: z.string().min(3, 'Contact details are required').max(100),
  location: z.string().max(100).default('Stadium Perimeter'),
  status: z.enum(['Found', 'Unclaimed', 'Claimed']).default('Unclaimed')
});

export const alertBroadcastSchema = z.object({
  message: z.string().min(5, 'Message must be at least 5 characters').max(300),
  severity: z.enum(['info', 'warning', 'danger'])
});

export const authRegisterSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('A valid email is required'),
  password: passwordSchema,
  role: z.enum(['fan', 'organizer']).default('fan')
});

export const authLoginSchema = z.object({
  email: z.string().email('A valid email is required'),
  password: passwordSchema
});

export const chatSchema = z.object({
  message: z.string().min(1, 'Message cannot be empty'),
  history: z.array(
    z.object({
      role: z.enum(['user', 'model']),
      text: z.string()
    })
  ).optional().default([]),
  language: z.string().optional()
});

export const matchSchema = z.object({
  itemDescription: z.string().min(3, 'Item description must be at least 3 characters').max(200)
});

export const seatRecommendationSchema = z.object({
  groupSize: z.number().int().min(1).max(20).default(1),
  priority: z.enum(['balanced', 'view', 'crowd', 'accessibility']).default('balanced'),
  needsAccessibility: z.boolean().default(false),
  preferredSectionId: z.string().min(1).optional()
});