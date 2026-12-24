import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { CategoriesService } from './categories.service.js';
import { ProductsService } from './products.service.js';
import { CATEGORY_REPOSITORY } from './repositories/category.repository.js';
import { InMemoryCategoryRepository } from './repositories/in-memory-category.repository.js';
import { InMemoryProductRepository } from './repositories/in-memory-product.repository.js';
import { PRODUCT_REPOSITORY } from './repositories/product.repository.js';

describe('Catalog Services', () => {
  let categoriesService: CategoriesService;
  let productsService: ProductsService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        CategoriesService,
        ProductsService,
        {
          provide: CATEGORY_REPOSITORY,
          useClass: InMemoryCategoryRepository,
        },
        {
          provide: PRODUCT_REPOSITORY,
          useClass: InMemoryProductRepository,
        },
      ],
    }).compile();

    categoriesService = moduleRef.get(CategoriesService);
    productsService = moduleRef.get(ProductsService);
  });

  describe('CategoriesService', () => {
    it('creates, lists, gets, and updates a category', async () => {
      const created = await categoriesService.create({ name: 'Electronics' });
      expect(created.id).toBeDefined();
      expect(created.isActive).toBe(true);

      const list = await categoriesService.findAll();
      expect(list.data).toHaveLength(1);
      expect(list.meta.total).toBe(1);

      const fetched = await categoriesService.findOne(created.id);
      expect(fetched.name).toBe('Electronics');

      const updated = await categoriesService.update(created.id, {
        name: 'Consumer Electronics',
        isActive: false,
      });
      expect(updated.name).toBe('Consumer Electronics');
      expect(updated.isActive).toBe(false);
    });

    it('rejects duplicate category names (case-insensitive)', async () => {
      await categoriesService.create({ name: 'Books' });
      await expect(categoriesService.create({ name: 'books' })).rejects.toThrow(
        ConflictException,
      );
    });

    it('throws NotFoundException for unknown category id', async () => {
      await expect(
        categoriesService.findOne('550e8400-e29b-41d4-a716-446655440000'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('ProductsService', () => {
    it('creates, filters, gets, and updates a product with integer price', async () => {
      const category = await categoriesService.create({ name: 'Peripherals' });
      const product = await productsService.create({
        name: 'Mechanical Keyboard',
        sku: 'KB-MECH-01',
        price: 199900,
        stock: 15,
        categoryId: category.id,
      });

      expect(Number.isInteger(product.price)).toBe(true);
      expect(product.price).toBe(199900);
      expect(product.isActive).toBe(true);

      const filtered = await productsService.findAll({
        categoryId: category.id,
      });
      expect(filtered.data).toHaveLength(1);
      expect(filtered.meta.total).toBe(1);

      const updated = await productsService.update(product.id, {
        price: 175000,
        stock: 0,
        isActive: false,
      });
      expect(updated.price).toBe(175000);
      expect(updated.stock).toBe(0);
      expect(updated.isActive).toBe(false);
    });

    it('rejects creating a product with nonexistent categoryId', async () => {
      await expect(
        productsService.create({
          name: 'Orphan Item',
          sku: 'ORPHAN-01',
          price: 1000,
          stock: 1,
          categoryId: '550e8400-e29b-41d4-a716-446655440000',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects duplicate product SKU on create and update', async () => {
      const category = await categoriesService.create({ name: 'Audio' });
      const first = await productsService.create({
        name: 'Headphones',
        sku: 'AUDIO-HP-1',
        price: 50000,
        stock: 5,
        categoryId: category.id,
      });
      const second = await productsService.create({
        name: 'Microphone',
        sku: 'AUDIO-MIC-1',
        price: 40000,
        stock: 3,
        categoryId: category.id,
      });

      await expect(
        productsService.create({
          name: 'Duplicate SKU',
          sku: 'AUDIO-HP-1',
          price: 10000,
          stock: 1,
          categoryId: category.id,
        }),
      ).rejects.toThrow(ConflictException);

      await expect(
        productsService.update(second.id, { sku: first.sku }),
      ).rejects.toThrow(ConflictException);
    });
  });
});
