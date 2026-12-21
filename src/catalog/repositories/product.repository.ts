import type { Product } from '../entities/product.entity.js';

export const PRODUCT_REPOSITORY = Symbol('PRODUCT_REPOSITORY');

export interface CreateProductData {
  name: string;
  sku: string;
  price: number;
  stock: number;
  categoryId: string;
  isActive: boolean;
}

export interface UpdateProductData {
  name?: string;
  sku?: string;
  price?: number;
  stock?: number;
  categoryId?: string;
  isActive?: boolean;
}

export interface ProductFilter {
  categoryId?: string;
  isActive?: boolean;
}

export interface ProductRepository {
  create(data: CreateProductData): Promise<Product>;
  findAll(filter?: ProductFilter): Promise<Product[]>;
  findById(id: string): Promise<Product | null>;
  findBySku(sku: string): Promise<Product | null>;
  update(id: string, data: UpdateProductData): Promise<Product | null>;
}
