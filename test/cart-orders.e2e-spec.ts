import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { setupSwagger } from './../src/swagger.js';

describe('Cart, Orders & ownership (e2e)', () => {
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

  async function registerCustomer(
    label: string,
  ): Promise<{ userId: string; accessToken: string }> {
    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: `${label.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.com`,
        name: label,
        password: 'CorrectHorse1',
      })
      .expect(201);
    return {
      userId: res.body.user.id as string,
      accessToken: res.body.accessToken as string,
    };
  }

  async function adminToken(): Promise<string> {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@shop.local', password: 'Password123!' })
      .expect(200);
    return login.body.accessToken as string;
  }

  async function createProduct(options?: {
    price?: number;
    stock?: number;
    isActive?: boolean;
  }): Promise<{ productId: string; price: number }> {
    const token = await adminToken();
    const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const catRes = await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: `CartCat ${suffix}` })
      .expect(201);

    const price = options?.price ?? 25000;
    const prodRes = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Cart Product',
        sku: `CART-${suffix}`,
        price,
        stock: options?.stock ?? 8,
        categoryId: catRes.body.id,
        isActive: options?.isActive ?? true,
      })
      .expect(201);

    return { productId: prodRes.body.id as string, price };
  }

  it('documents cart and order endpoints in Swagger', async () => {
    const res = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);
    const paths = res.body.paths as Record<string, unknown>;
    const schemas = res.body.components?.schemas as Record<string, unknown>;

    expect(paths['/cart']).toBeDefined();
    expect(paths['/cart/items']).toBeDefined();
    expect(paths['/cart/items/{productId}']).toBeDefined();
    expect(paths['/orders']).toBeDefined();
    expect(paths['/orders/{id}']).toBeDefined();
    expect(paths['/orders/{id}/cancel']).toBeDefined();

    expect(schemas.AddCartItemDto).toBeDefined();
    expect(schemas.UpdateCartItemDto).toBeDefined();
    expect(schemas.CartResponseDto).toBeDefined();
    expect(schemas.OrderResponseDto).toBeDefined();
  });

  it('adds items, updates quantity, computes totals from DB prices, and removes items', async () => {
    const { accessToken: userId } = await registerCustomer('Cart User');
    const { productId, price } = await createProduct({
      price: 19900,
      stock: 10,
    });

    const added = await request(app.getHttpServer())
      .post('/cart/items')
      .set('Authorization', `Bearer ${userId}`)
      .send({ productId, quantity: 2 })
      .expect(201);

    expect(added.body.items).toHaveLength(1);
    expect(added.body.items[0].unitPrice).toBe(price);
    expect(added.body.items[0].lineTotal).toBe(price * 2);
    expect(added.body.total).toBe(price * 2);
    expect(added.body.createdAt).toMatch(/Z$/);

    const updated = await request(app.getHttpServer())
      .patch(`/cart/items/${productId}`)
      .set('Authorization', `Bearer ${userId}`)
      .send({ quantity: 3 })
      .expect(200);

    expect(updated.body.items[0].quantity).toBe(3);
    expect(updated.body.total).toBe(price * 3);

    const viewed = await request(app.getHttpServer())
      .get('/cart')
      .set('Authorization', `Bearer ${userId}`)
      .expect(200);
    expect(viewed.body.total).toBe(price * 3);

    const removed = await request(app.getHttpServer())
      .delete(`/cart/items/${productId}`)
      .set('Authorization', `Bearer ${userId}`)
      .expect(200);
    expect(removed.body.items).toHaveLength(0);
    expect(removed.body.total).toBe(0);
  });

  it('rejects quantity outside 1-10 and inactive products', async () => {
    const { accessToken: userId } = await registerCustomer('Validation User');
    const active = await createProduct();
    const inactive = await createProduct({ isActive: false });

    await request(app.getHttpServer())
      .post('/cart/items')
      .set('Authorization', `Bearer ${userId}`)
      .send({ productId: active.productId, quantity: 0 })
      .expect(400);

    await request(app.getHttpServer())
      .post('/cart/items')
      .set('Authorization', `Bearer ${userId}`)
      .send({ productId: active.productId, quantity: 11 })
      .expect(400);

    await request(app.getHttpServer())
      .post('/cart/items')
      .set('Authorization', `Bearer ${userId}`)
      .send({ productId: inactive.productId, quantity: 1 })
      .expect(400);
  });

  it('places an order from the cart using DB prices and lists only the owner orders', async () => {
    const { accessToken: userA } = await registerCustomer('Buyer A');
    const { accessToken: userB } = await registerCustomer('Buyer B');
    const { productId, price } = await createProduct({
      price: 15000,
      stock: 5,
    });

    await request(app.getHttpServer())
      .post('/cart/items')
      .set('Authorization', `Bearer ${userA}`)
      .send({ productId, quantity: 2 })
      .expect(201);

    const orderRes = await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${userA}`)
      .expect(201);

    expect(orderRes.body.status).toBe('pending_payment');
    expect(orderRes.body.items[0].unitPrice).toBe(price);
    expect(orderRes.body.items[0].quantity).toBe(2);
    expect(orderRes.body.totalAmount).toBe(price * 2);
    expect(orderRes.body.createdAt).toMatch(/Z$/);

    const myOrders = await request(app.getHttpServer())
      .get('/orders')
      .set('Authorization', `Bearer ${userA}`)
      .expect(200);
    expect(myOrders.body.data).toHaveLength(1);

    const otherOrders = await request(app.getHttpServer())
      .get('/orders')
      .set('Authorization', `Bearer ${userB}`)
      .expect(200);
    expect(otherOrders.body.data).toHaveLength(0);

    await request(app.getHttpServer())
      .get(`/orders/${orderRes.body.id}`)
      .set('Authorization', `Bearer ${userA}`)
      .expect(200);

    const leaked = await request(app.getHttpServer())
      .get(`/orders/${orderRes.body.id}`)
      .set('Authorization', `Bearer ${userB}`)
      .expect(404);

    expect(leaked.body).toEqual(
      expect.objectContaining({
        statusCode: 404,
        error: 'Not Found',
      }),
    );
    expect(leaked.body.items).toBeUndefined();
    expect(leaked.body.totalAmount).toBeUndefined();
    expect(leaked.body.status).toBeUndefined();
  });

  it('returns 409 when placing an order with insufficient stock and allows cancelling pending_payment', async () => {
    const { accessToken: userId } = await registerCustomer('Stock User');
    const { productId } = await createProduct({ stock: 1 });

    await request(app.getHttpServer())
      .post('/cart/items')
      .set('Authorization', `Bearer ${userId}`)
      .send({ productId, quantity: 2 })
      .expect(201);

    await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${userId}`)
      .expect(409);

    await request(app.getHttpServer())
      .patch(`/cart/items/${productId}`)
      .set('Authorization', `Bearer ${userId}`)
      .send({ quantity: 1 })
      .expect(200);

    const orderRes = await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${userId}`)
      .expect(201);

    const cancelled = await request(app.getHttpServer())
      .post(`/orders/${orderRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${userId}`)
      .expect(200);

    expect(cancelled.body.status).toBe('cancelled');
  });
});
