import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../index.js';
import { dbState } from '../db.js';

const baseUser = {
  name: 'Regression User',
  email: 'regression.user@example.com',
  password: 'StrongPass!123',
  role: 'fan'
};

beforeEach(() => {
  dbState.users.length = 0;
});

describe('Auth API regression tests', () => {
  it('serves the health endpoint successfully', async () => {
    const response = await request(app)
      .get('/health')
      .expect(200);

    expect(response.body.status).toBe('OK');
  });

  it('registers a user and returns a JWT token', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send(baseUser)
      .expect(201);

    expect(response.body.token).toBeTruthy();
    expect(response.body.user.email).toBe(baseUser.email);
    expect(response.body.user.role).toBe(baseUser.role);
  });

  it('prevents duplicate registration for an existing email', async () => {
    await request(app)
      .post('/api/auth/register')
      .send(baseUser)
      .expect(201);

    const response = await request(app)
      .post('/api/auth/register')
      .send(baseUser)
      .expect(409);

    expect(response.body.error).toBe('User with this email already exists');
  });

  it('logs in an existing user and returns the same user payload', async () => {
    await request(app)
      .post('/api/auth/register')
      .send(baseUser)
      .expect(201);

    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: baseUser.email,
        password: baseUser.password
      })
      .expect(200);

    expect(response.body.token).toBeTruthy();
    expect(response.body.user.email).toBe(baseUser.email);
  });

  it('rejects an invalid password during login', async () => {
    await request(app)
      .post('/api/auth/register')
      .send(baseUser)
      .expect(201);

    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: baseUser.email,
        password: 'WrongPass!123'
      })
      .expect(401);

    expect(response.body.error).toBe('Invalid email or password');
  });

  it('returns live stadium crowd data for fan-facing read paths', async () => {
    const response = await request(app)
      .get('/api/stadium/crowd')
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body[0]).toHaveProperty('id');
    expect(response.body[0]).toHaveProperty('name');
  });

  it('returns a seat recommendation from live crowd data', async () => {
    const response = await request(app)
      .post('/api/ai/seat-recommendations')
      .send({ groupSize: 3, priority: 'crowd', needsAccessibility: false })
      .expect(200);

    expect(response.body.recommendation).toMatchObject({
      sectionId: expect.any(String),
      sectionName: expect.any(String),
      remainingSeats: expect.any(Number)
    });
    expect(response.body.alternatives).toHaveLength(2);
  });
  it('requires a valid JWT for protected stadium writes', async () => {
    const response = await request(app)
      .post('/api/stadium/crowd/update')
      .send({ id: 'sec-a', current: 13000 })
      .expect(401);

    expect(response.body.error).toMatch(/Unauthorized|Missing or malformed authorization token/);
  });
});
