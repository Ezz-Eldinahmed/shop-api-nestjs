import type { Category } from '../entities/category.entity.js';

export const CATEGORY_REPOSITORY = Symbol('CATEGORY_REPOSITORY');

export interface CreateCategoryData {
  name: string;
  description?: string;
  isActive: boolean;
}

export interface UpdateCategoryData {
  name?: string;
  description?: string;
  isActive?: boolean;
}

export interface CategoryPage {
  items: Category[];
  total: number;
}

export interface CategoryListQuery {
  skip?: number;
  take?: number;
}

export interface CategoryRepository {
  create(data: CreateCategoryData): Promise<Category>;
  findAll(query?: CategoryListQuery): Promise<CategoryPage>;
  findById(id: string): Promise<Category | null>;
  findByName(name: string): Promise<Category | null>;
  update(id: string, data: UpdateCategoryData): Promise<Category | null>;
}
