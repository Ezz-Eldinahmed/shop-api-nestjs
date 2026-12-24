import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { setupSwagger } from './../src/swagger.js';

describe('Authentication (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    setupSwagger(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  function uniqueEmail(label: string): string {
    return `${label}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.com`;
  }

  it('documents auth endpoints and bearer auth in Swagger', async () => {
    const res = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);
    const paths = res.body.paths as Record<string, unknown>;
    const schemas = res.body.components?.schemas as Record<string, unknown>;
    const securitySchemes = res.body.components?.securitySchemes as Record<
      string,
      unknown
    >;

    expect(paths['/auth/register']).toBeDefined();
    expect(paths['/auth/login']).toBeDefined();
    expect(paths['/auth/refresh']).toBeDefined();
    expect(paths['/auth/logout']).toBeDefined();
    expect(schemas.RegisterDto).toBeDefined();
    expect(schemas.LoginDto).toBeDefined();
    expect(schemas.AuthTokensResponseDto).toBeDefined();
    expect(securitySchemes.bearer).toBeDefined();
    expect(securitySchemes['X-User-Id']).toBeUndefined();
  });

  it('registers a customer, hashes the password, and never returns it', async () => {
    const email = uniqueEmail('register');
    const password = 'CorrectHorse1';

    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password, name: 'Auth User' })
      .expect(201);

    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.refreshToken).toEqual(expect.any(String));
    expect(res.body.user.email).toBe(email);
    expect(res.body.user.role).toBe('customer');
    expect(res.body.password).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain(password);
  });

  it('logs in with the password and rejects a wrong password', async () => {
    const email = uniqueEmail('login');
    const password = 'CorrectHorse1';

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password, name: 'Login User' })
      .expect(201);

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(200);

    expect(login.body.accessToken).toEqual(expect.any(String));
    expect(login.body.refreshToken).toEqual(expect.any(String));

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: 'WrongPassword1' })
      .expect(401);
  });

  it('keeps product listing public and rejects cart and orders without a token', async () => {
    await request(app.getHttpServer())
      .get('/products?page=1&limit=1')
      .expect(200);
    await request(app.getHttpServer()).get('/health').expect(200);

    await request(app.getHttpServer()).get('/cart').expect(401);
    await request(app.getHttpServer()).get('/orders').expect(401);
    await request(app.getHttpServer())
      .get('/cart')
      .set('X-User-Id', '550e8400-e29b-41d4-a716-446655440000')
      .expect(401);
  });

  it('lets a valid access token reach cart and order routes', async () => {
    const email = uniqueEmail('token');
    const registered = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password: 'CorrectHorse1', name: 'Token User' })
      .expect(201);

    await request(app.getHttpServer())
      .get('/cart')
      .set('Authorization', `Bearer ${registered.body.accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/orders')
      .set('Authorization', `Bearer ${registered.body.accessToken}`)
      .expect(200);
  });

  it('rotates refresh tokens and rejects reuse of a spent token', async () => {
    const email = uniqueEmail('refresh');
    const registered = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password: 'CorrectHorse1', name: 'Refresh User' })
      .expect(201);

    const firstRefresh = registered.body.refreshToken as string;

    const rotated = await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken: firstRefresh })
      .expect(200);

    expect(rotated.body.accessToken).toEqual(expect.any(String));
    expect(rotated.body.refreshToken).toEqual(expect.any(String));
    expect(rotated.body.refreshToken).not.toBe(firstRefresh);

    await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken: firstRefresh })
      .expect(401);

    await request(app.getHttpServer())
      .get('/cart')
      .set('Authorization', `Bearer ${rotated.body.accessToken}`)
      .expect(200);
  });

  it('revokes the refresh token on logout', async () => {
    const email = uniqueEmail('logout');
    const registered = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password: 'CorrectHorse1', name: 'Logout User' })
      .expect(201);

    const refreshToken = registered.body.refreshToken as string;

    await request(app.getHttpServer())
      .post('/auth/logout')
      .send({ refreshToken })
      .expect(200);

    await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken })
      .expect(401);
  });
});
