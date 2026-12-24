import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Category } from '../entities/category.entity.js';
import type {
  CategoryListQuery,
  CategoryPage,
  CategoryRepository,
  CreateCategoryData,
  UpdateCategoryData,
} from './category.repository.js';

@Injectable()
export class InMemoryCategoryRepository implements CategoryRepository {
  private readonly store = new Map<string, Category>();

  async create(data: CreateCategoryData): Promise<Category> {
    const now = new Date();
    const category: Category = {
      id: randomUUID(),
      name: data.name,
      ...(data.description !== undefined
        ? { description: data.description }
        : {}),
      isActive: data.isActive,
      createdAt: now,
      updatedAt: now,
    };
    this.store.set(category.id, category);
    return category;
  }

  async findAll(query?: CategoryListQuery): Promise<CategoryPage> {
    const items = Array.from(this.store.values());
    const skip = query?.skip ?? 0;
    const take = query?.take ?? items.length;
    return { items: items.slice(skip, skip + take), total: items.length };
  }

  async findById(id: string): Promise<Category | null> {
    return this.store.get(id) ?? null;
  }

  async findByName(name: string): Promise<Category | null> {
    const normalized = name.trim().toLowerCase();
    for (const category of this.store.values()) {
      if (category.name.trim().toLowerCase() === normalized) {
        return category;
      }
    }
    return null;
  }

  async update(id: string, data: UpdateCategoryData): Promise<Category | null> {
    const existing = this.store.get(id);
    if (!existing) {
      return null;
    }

    const updated: Category = {
      ...existing,
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.description !== undefined
        ? { description: data.description }
        : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      updatedAt: new Date(),
    };
    this.store.set(id, updated);
    return updated;
  }
}
