import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { setupSwagger } from './../src/swagger.js';

describe('Catalog, Customers & Swagger (e2e)', () => {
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

  it('documents all catalog and customer endpoints and schemas at /docs and /docs-json', async () => {
    await request(app.getHttpServer()).get('/docs').expect(200);

    const res = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);
    const paths = res.body.paths as Record<string, unknown>;
    const schemas = res.body.components?.schemas as Record<string, unknown>;

    expect(paths['/categories']).toBeDefined();
    expect(paths['/categories/{id}']).toBeDefined();
    expect(paths['/products']).toBeDefined();
    expect(paths['/products/{id}']).toBeDefined();
    expect(paths['/customers']).toBeDefined();
    expect(paths['/customers/{id}']).toBeDefined();

    expect(schemas.CreateCategoryDto).toBeDefined();
    expect(schemas.UpdateCategoryDto).toBeDefined();
    expect(schemas.CategoryResponseDto).toBeDefined();
    expect(schemas.CreateProductDto).toBeDefined();
    expect(schemas.UpdateProductDto).toBeDefined();
    expect(schemas.ProductResponseDto).toBeDefined();
    expect(schemas.RegisterCustomerDto).toBeDefined();
    expect(schemas.CustomerResponseDto).toBeDefined();
    expect(schemas.ErrorResponseDto).toBeDefined();
  });

  async function adminToken(): Promise<string> {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@shop.local', password: 'Password123!' })
      .expect(200);
    return login.body.accessToken as string;
  }

  it('handles categories and products CRUD with validation and consistent error format', async () => {
    const token = await adminToken();
    const suffix = Date.now().toString();
    const catRes = await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: `Apparel ${suffix}`, description: 'Shirts and hoodies' })
      .expect(201);

    const categoryId = catRes.body.id as string;
    expect(categoryId).toBeDefined();
    expect(catRes.body.isActive).toBe(true);

    // Reject float price, negative stock, bad SKU
    const invalidProd = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Cotton Shirt',
        sku: 'bad sku!',
        price: 19.99,
        stock: -1,
        categoryId,
      })
      .expect(400);

    expect(invalidProd.body).toEqual(
      expect.objectContaining({
        statusCode: 400,
        error: 'Bad Request',
        path: '/products',
        timestamp: expect.any(String),
        message: expect.any(Array),
      }),
    );

    const sku = `SHIRT-BLK-${suffix}`;
    const prodRes = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Cotton Shirt',
        sku,
        price: 49900,
        stock: 10,
        categoryId,
      })
      .expect(201);

    const productId = prodRes.body.id as string;
    expect(prodRes.body.price).toBe(49900);

    const listRes = await request(app.getHttpServer())
      .get(`/products?categoryId=${categoryId}`)
      .expect(200);
    expect(listRes.body.data).toHaveLength(1);

    const patchRes = await request(app.getHttpServer())
      .patch(`/products/${productId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ price: 45000, stock: 0, isActive: false })
      .expect(200);

    expect(patchRes.body.price).toBe(45000);
    expect(patchRes.body.stock).toBe(0);
    expect(patchRes.body.isActive).toBe(false);

    const notFound = await request(app.getHttpServer())
      .get('/products/550e8400-e29b-41d4-a716-446655440000')
      .expect(404);

    expect(notFound.body).toEqual(
      expect.objectContaining({
        statusCode: 404,
        error: 'Not Found',
        path: '/products/550e8400-e29b-41d4-a716-446655440000',
        timestamp: expect.any(String),
      }),
    );
  });

  it('registers and retrieves customers with validation and role support', async () => {
    const token = await adminToken();
    const invalidCustomer = await request(app.getHttpServer())
      .post('/customers')
      .set('Authorization', `Bearer ${token}`)
      .send({
        email: 'not-an-email',
        name: 'Bob',
        password: 'CorrectHorse1',
        role: 'superadmin',
      })
      .expect(400);

    expect(invalidCustomer.body).toEqual(
      expect.objectContaining({
        statusCode: 400,
        error: 'Bad Request',
        path: '/customers',
        message: expect.any(Array),
      }),
    );

    const email = `bob-${Date.now()}@example.com`;
    const regRes = await request(app.getHttpServer())
      .post('/customers')
      .set('Authorization', `Bearer ${token}`)
      .send({
        email,
        name: 'Bob Builder',
        password: 'CorrectHorse1',
        role: 'admin',
      })
      .expect(201);

    expect(regRes.body.role).toBe('admin');

    const getRes = await request(app.getHttpServer())
      .get(`/customers/${regRes.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(getRes.body.email).toBe(email);
  });
});
