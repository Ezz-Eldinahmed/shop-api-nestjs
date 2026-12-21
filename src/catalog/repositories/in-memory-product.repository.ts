import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Product } from '../entities/product.entity.js';
import type {
  CreateProductData,
  ProductFilter,
  ProductRepository,
  UpdateProductData,
} from './product.repository.js';

@Injectable()
export class InMemoryProductRepository implements ProductRepository {
  private readonly store = new Map<string, Product>();

  async create(data: CreateProductData): Promise<Product> {
    const now = new Date();
    const product: Product = {
      id: randomUUID(),
      name: data.name,
      sku: data.sku,
      price: data.price,
      stock: data.stock,
      categoryId: data.categoryId,
      isActive: data.isActive,
      createdAt: now,
      updatedAt: now,
    };
    this.store.set(product.id, product);
    return product;
  }

  async findAll(filter?: ProductFilter): Promise<Product[]> {
    const products = Array.from(this.store.values());
    if (!filter) {
      return products;
    }
    return products.filter((product) => {
      if (filter.categoryId !== undefined && product.categoryId !== filter.categoryId) {
        return false;
      }
      if (filter.isActive !== undefined && product.isActive !== filter.isActive) {
        return false;
      }
      return true;
    });
  }

  async findById(id: string): Promise<Product | null> {
    return this.store.get(id) ?? null;
  }

  async findBySku(sku: string): Promise<Product | null> {
    for (const product of this.store.values()) {
      if (product.sku === sku) {
        return product;
      }
    }
    return null;
  }

  async update(id: string, data: UpdateProductData): Promise<Product | null> {
    const existing = this.store.get(id);
    if (!existing) {
      return null;
    }

    const updated: Product = {
      ...existing,
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.sku !== undefined ? { sku: data.sku } : {}),
      ...(data.price !== undefined ? { price: data.price } : {}),
      ...(data.stock !== undefined ? { stock: data.stock } : {}),
      ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      updatedAt: new Date(),
    };
    this.store.set(id, updated);
    return updated;
  }
}
