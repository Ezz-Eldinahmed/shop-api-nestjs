import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { isRecordNotFound } from '../../prisma/prisma-errors.js';
import type { Category } from '../entities/category.entity.js';
import type {
  CategoryListQuery,
  CategoryPage,
  CategoryRepository,
  CreateCategoryData,
  UpdateCategoryData,
} from './category.repository.js';

@Injectable()
export class PrismaCategoryRepository implements CategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateCategoryData): Promise<Category> {
    const record = await this.prisma.category.create({
      data: {
        name: data.name,
        description: data.description,
        isActive: data.isActive,
      },
    });
    return toCategory(record);
  }

  async findAll(query?: CategoryListQuery): Promise<CategoryPage> {
    const where = {};
    const [records, total] = await this.prisma.$transaction([
      this.prisma.category.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: query?.skip,
        take: query?.take,
      }),
      this.prisma.category.count({ where }),
    ]);
    return { items: records.map(toCategory), total };
  }

  async findById(id: string): Promise<Category | null> {
    const record = await this.prisma.category.findUnique({ where: { id } });
    return record ? toCategory(record) : null;
  }

  async findByName(name: string): Promise<Category | null> {
    const record = await this.prisma.category.findFirst({
      where: { name },
    });
    return record ? toCategory(record) : null;
  }

  async update(id: string, data: UpdateCategoryData): Promise<Category | null> {
    try {
      const record = await this.prisma.category.update({
        where: { id },
        data: {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.description !== undefined
            ? { description: data.description }
            : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        },
      });
      return toCategory(record);
    } catch (error) {
      if (isRecordNotFound(error)) {
        return null;
      }
      throw error;
    }
  }
}

function toCategory(record: {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): Category {
  return {
    id: record.id,
    name: record.name,
    ...(record.description !== null ? { description: record.description } : {}),
    isActive: record.isActive,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}
