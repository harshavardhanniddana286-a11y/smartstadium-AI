import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/user.js';
import { validate, authRegisterSchema, authLoginSchema } from '../middleware/validator.js';
import { env } from '../config/env.js';
import { dbState } from '../db.js';

const router = Router();

const ALLOWED_ROLES = new Set(['fan', 'organizer']);

const isMongoReady = () => Boolean(process.env.MONGO_URI && mongoose.connection.readyState === 1);
const normalizeEmail = (email) => String(email || '').trim().toLowerCase();
const normalizeRole = (role) => (ALLOWED_ROLES.has(role) ? role : 'fan');

const createToken = (user) => jwt.sign(
  { id: user._id || user.id, email: user.email, role: user.role },
  env.JWT_SECRET,
  { expiresIn: env.JWT_EXPIRES_IN }
);

const getUserByEmail = async (email) => {
  if (isMongoReady()) {
    return User.findOne({ email });
  }
  return dbState.users.find(user => user.email === email) || null;
};

const createUserRecord = async ({ name, email, passwordHash, role }) => {
  if (isMongoReady()) {
    return User.create({ name, email, passwordHash, role });
  }

  const user = {
    id: `user-${Date.now()}`,
    name,
    email,
    passwordHash,
    role,
    createdAt: new Date().toISOString()
  };
  dbState.users.push(user);
  return user;
};

router.post('/register', validate(authRegisterSchema), async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const normalizedEmail = normalizeEmail(email);
    const normalizedRole = normalizeRole(role);

    const existingUser = await getUserByEmail(normalizedEmail);
    if (existingUser) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUserRecord({
      name: String(name || '').trim(),
      email: normalizedEmail,
      passwordHash,
      role: normalizedRole
    });

    const token = createToken(user);
    res.status(201).json({
      token,
      user: {
        id: user._id || user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
});

router.post('/login', validate(authLoginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = normalizeEmail(email);
    const user = await getUserByEmail(normalizedEmail);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = createToken(user);
    res.json({
      token,
      user: {
        id: user._id || user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
