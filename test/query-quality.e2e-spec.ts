import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { setupSwagger } from './../src/swagger.js';

describe('Query quality (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    setupSwagger(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterEach(async () => {
    await app.close();
  });

  it('documents pagination, product filters, and GET /me/orders', async () => {
    const res = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);
    const paths = res.body.paths as Record<string, unknown>;
    const schemas = res.body.components?.schemas as Record<string, unknown>;

    expect(paths['/me/orders']).toBeDefined();
    expect(schemas.PaginationDto).toBeDefined();
    expect(schemas.PaginatedProductsResponseDto).toBeDefined();
    expect(schemas.PaginatedOrdersResponseDto).toBeDefined();
  });

  it('paginates list endpoints with a shared envelope', async () => {
    const products = await request(app.getHttpServer())
      .get('/products?page=1&limit=5')
      .expect(200);

    expect(products.body.data).toHaveLength(5);
    expect(products.body.meta).toEqual(
      expect.objectContaining({
        page: 1,
        limit: 5,
        total: expect.any(Number),
        totalPages: expect.any(Number),
      }),
    );

    const categories = await request(app.getHttpServer())
      .get('/categories?page=1&limit=2')
      .expect(200);
    expect(categories.body.data.length).toBeLessThanOrEqual(2);
    expect(categories.body.meta.limit).toBe(2);

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@shop.local', password: 'Password123!' })
      .expect(200);

    const customers = await request(app.getHttpServer())
      .get('/customers?page=1&limit=3')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);
    expect(customers.body.data.length).toBeLessThanOrEqual(3);
    expect(customers.body.meta.page).toBe(1);
  });

  async function adminToken(): Promise<string> {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@shop.local', password: 'Password123!' })
      .expect(200);
    return login.body.accessToken as string;
  }

  it('filters, searches, and sorts products', async () => {
    const token = await adminToken();
    const suffix = Date.now().toString();
    const cat = await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: `FilterCat ${suffix}` })
      .expect(201);

    await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: `Alpha Lamp ${suffix}`,
        sku: `LAMP-A-${suffix}`,
        price: 10000,
        stock: 4,
        categoryId: cat.body.id,
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: `Beta Lamp ${suffix}`,
        sku: `LAMP-B-${suffix}`,
        price: 30000,
        stock: 4,
        categoryId: cat.body.id,
      })
      .expect(201);

    const filtered = await request(app.getHttpServer())
      .get(
        `/products?categoryId=${cat.body.id}&minPrice=20000&maxPrice=40000&q=Beta&sort=price`,
      )
      .expect(200);

    expect(filtered.body.data).toHaveLength(1);
    expect(filtered.body.data[0].name).toContain('Beta Lamp');
    expect(filtered.body.data[0].price).toBe(30000);

    const sorted = await request(app.getHttpServer())
      .get(`/products?categoryId=${cat.body.id}&sort=-price`)
      .expect(200);
    expect(sorted.body.data[0].price).toBeGreaterThanOrEqual(
      sorted.body.data[1].price,
    );
  });

  it('returns my orders with items and product names without N+1 queries', async () => {
    const customer = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: `n1-${Date.now()}@example.com`,
        name: 'N Plus One',
        password: 'CorrectHorse1',
      })
      .expect(201);
    const userId = customer.body.user.id as string;
    const accessToken = customer.body.accessToken as string;

    const category = await prisma.category.create({
      data: { name: `N1 Cat ${Date.now()}` },
    });

    for (let i = 0; i < 50; i++) {
      const product = await prisma.product.create({
        data: {
          name: `N1 Product ${i}`,
          sku: `N1-${Date.now()}-${i}`,
          price: 1000 + i,
          stock: 10,
          categoryId: category.id,
        },
      });
      await prisma.order.create({
        data: {
          userId,
          totalAmount: product.price,
          items: {
            create: {
              productId: product.id,
              quantity: 1,
              unitPrice: product.price,
            },
          },
        },
      });
    }

    const queries: string[] = [];
    prisma.$on('query', (event) => {
      queries.push(event.query);
    });

    const res = await request(app.getHttpServer())
      .get('/me/orders?page=1&limit=50')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.data).toHaveLength(50);
    expect(res.body.data[0].items[0].productName).toEqual(expect.any(String));
    expect(res.body.meta.total).toBeGreaterThanOrEqual(50);

    const selectQueries = queries.filter((sql) =>
      sql.trim().toUpperCase().startsWith('SELECT'),
    );
    expect(selectQueries.length).toBeLessThan(10);
    expect(selectQueries.length).toBeLessThan(50);
  });

  it('cancels an order in a transaction and restores stock for every item', async () => {
    const customer = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: `cancel-${Date.now()}@example.com`,
        name: 'Cancel User',
        password: 'CorrectHorse1',
      })
      .expect(201);
    const accessToken = customer.body.accessToken as string;
    const admin = await adminToken();

    const category = await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${admin}`)
      .send({ name: `CancelCat ${Date.now()}` })
      .expect(201);

    const product = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${admin}`)
      .send({
        name: 'Cancel Product',
        sku: `CAN-${Date.now()}`,
        price: 5000,
        stock: 5,
        categoryId: category.body.id,
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/cart/items')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ productId: product.body.id, quantity: 2 })
      .expect(201);

    const order = await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(201);

    const afterOrder = await request(app.getHttpServer())
      .get(`/products/${product.body.id}`)
      .expect(200);
    expect(afterOrder.body.stock).toBe(3);

    await request(app.getHttpServer())
      .post(`/orders/${order.body.id}/cancel`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    const afterCancel = await request(app.getHttpServer())
      .get(`/products/${product.body.id}`)
      .expect(200);
    expect(afterCancel.body.stock).toBe(5);
  });
});
