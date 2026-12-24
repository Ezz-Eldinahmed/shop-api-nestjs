import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/configure-app.js';
import { setupSwagger } from './../src/swagger.js';

describe('Authorization, roles, and rate limiting (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    setupSwagger(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  function uniqueEmail(label: string): string {
    const slug = label.toLowerCase().replace(/\s+/g, '-');
    return `${slug}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.com`;
  }

  async function adminToken(): Promise<string> {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@shop.local', password: 'Password123!' })
      .expect(200);
    return login.body.accessToken as string;
  }

  async function registerCustomer(
    label: string,
  ): Promise<{ userId: string; accessToken: string }> {
    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: uniqueEmail(label),
        name: label,
        password: 'CorrectHorse1',
      })
      .expect(201);
    return {
      userId: res.body.user.id as string,
      accessToken: res.body.accessToken as string,
    };
  }

  async function createCatalogItem(admin: string): Promise<{
    categoryId: string;
    productId: string;
  }> {
    const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const category = await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${admin}`)
      .send({ name: `AuthzCat ${suffix}` })
      .expect(201);

    const product = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${admin}`)
      .send({
        name: 'Authz Product',
        sku: `AUTHZ-${suffix}`,
        price: 12000,
        stock: 6,
        categoryId: category.body.id,
      })
      .expect(201);

    return {
      categoryId: category.body.id as string,
      productId: product.body.id as string,
    };
  }

  it('lets guests browse public routes and rejects protected routes with 401', async () => {
    await request(app.getHttpServer()).get('/').expect(200);
    await request(app.getHttpServer()).get('/health').expect(200);
    await request(app.getHttpServer())
      .get('/products?page=1&limit=1')
      .expect(200);
    await request(app.getHttpServer())
      .get('/categories?page=1&limit=1')
      .expect(200);

    await request(app.getHttpServer())
      .post('/categories')
      .send({ name: 'Guest Cat' })
      .expect(401);
    await request(app.getHttpServer())
      .post('/products')
      .send({
        name: 'Guest Product',
        sku: 'GUEST-1',
        price: 1000,
        stock: 1,
        categoryId: '550e8400-e29b-41d4-a716-446655440000',
      })
      .expect(401);
    await request(app.getHttpServer()).get('/customers').expect(401);
    await request(app.getHttpServer()).get('/cart').expect(401);
    await request(app.getHttpServer()).get('/orders').expect(401);
  });

  it('forbids customers from catalog writes, customer admin, and other users orders', async () => {
    const admin = await adminToken();
    const customer = await registerCustomer('Role Customer');
    const other = await registerCustomer('Other Customer');
    const { categoryId, productId } = await createCatalogItem(admin);

    await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${customer.accessToken}`)
      .send({ name: `Nope ${Date.now()}` })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/categories/${categoryId}`)
      .set('Authorization', `Bearer ${customer.accessToken}`)
      .send({ description: 'nope' })
      .expect(403);

    await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${customer.accessToken}`)
      .send({
        name: 'Nope Product',
        sku: `NOPE-${Date.now()}`,
        price: 1000,
        stock: 1,
        categoryId,
      })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/products/${productId}`)
      .set('Authorization', `Bearer ${customer.accessToken}`)
      .send({ stock: 1 })
      .expect(403);

    await request(app.getHttpServer())
      .get('/customers')
      .set('Authorization', `Bearer ${customer.accessToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/cart')
      .set('Authorization', `Bearer ${customer.accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post('/cart/items')
      .set('Authorization', `Bearer ${other.accessToken}`)
      .send({ productId, quantity: 1 })
      .expect(201);

    const otherOrder = await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${other.accessToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .get(`/orders/${otherOrder.body.id}`)
      .set('Authorization', `Bearer ${customer.accessToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .post(`/orders/${otherOrder.body.id}/cancel`)
      .set('Authorization', `Bearer ${customer.accessToken}`)
      .expect(404);

    const mine = await request(app.getHttpServer())
      .get('/orders')
      .set('Authorization', `Bearer ${customer.accessToken}`)
      .expect(200);
    expect(mine.body.data).toHaveLength(0);
  });

  it('lets admins manage catalog and stock and see every order', async () => {
    const admin = await adminToken();
    const customer = await registerCustomer('Buyer');
    const { categoryId, productId } = await createCatalogItem(admin);

    await request(app.getHttpServer())
      .patch(`/categories/${categoryId}`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ description: 'Updated by admin' })
      .expect(200);

    const stockPatch = await request(app.getHttpServer())
      .patch(`/products/${productId}`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ stock: 4 })
      .expect(200);
    expect(stockPatch.body.stock).toBe(4);

    await request(app.getHttpServer())
      .get('/customers?page=1&limit=1')
      .set('Authorization', `Bearer ${admin}`)
      .expect(200);

    await request(app.getHttpServer())
      .post('/cart/items')
      .set('Authorization', `Bearer ${customer.accessToken}`)
      .send({ productId, quantity: 1 })
      .expect(201);

    const order = await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${customer.accessToken}`)
      .expect(201);

    const allOrders = await request(app.getHttpServer())
      .get('/orders?page=1&limit=50')
      .set('Authorization', `Bearer ${admin}`)
      .expect(200);
    expect(
      (allOrders.body.data as Array<{ id: string }>).some(
        (item) => item.id === order.body.id,
      ),
    ).toBe(true);

    await request(app.getHttpServer())
      .get(`/orders/${order.body.id}`)
      .set('Authorization', `Bearer ${admin}`)
      .expect(200);
  });

  it('returns 429 on the 6th login attempt within a minute', async () => {
    const email = uniqueEmail('throttle');
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password: 'CorrectHorse1', name: 'Throttle User' })
      .expect(201);

    for (let attempt = 1; attempt <= 5; attempt++) {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email, password: 'WrongPassword1' })
        .expect(401);
    }

    const blocked = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: 'WrongPassword1' })
      .expect(429);

    expect(blocked.body.statusCode).toBe(429);
  });

  it('sets security headers and CORS for an allowed origin', async () => {
    const res = await request(app.getHttpServer())
      .get('/health')
      .set('Origin', 'http://localhost:5173')
      .expect(200);

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBeDefined();
    expect(res.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );

    const preflight = await request(app.getHttpServer())
      .options('/cart')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'GET')
      .expect(204);

    expect(preflight.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );
  });
});
