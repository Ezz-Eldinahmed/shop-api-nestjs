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

export type ProductSortField = 'name' | 'price' | 'createdAt';

export interface ProductFilter {
  categoryId?: string;
  isActive?: boolean;
  minPrice?: number;
  maxPrice?: number;
  q?: string;
  sortField?: ProductSortField;
  sortDirection?: 'asc' | 'desc';
  skip?: number;
  take?: number;
}

export interface ProductPage {
  items: Product[];
  total: number;
}

export interface ProductRepository {
  create(data: CreateProductData): Promise<Product>;
  findAll(filter?: ProductFilter): Promise<ProductPage>;
  findById(id: string): Promise<Product | null>;
  findBySku(sku: string): Promise<Product | null>;
  update(id: string, data: UpdateProductData): Promise<Product | null>;
}
