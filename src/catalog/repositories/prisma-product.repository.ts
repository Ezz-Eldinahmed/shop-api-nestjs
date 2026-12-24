import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { isRecordNotFound } from '../../prisma/prisma-errors.js';
import type { Product } from '../entities/product.entity.js';
import type {
  CreateProductData,
  ProductFilter,
  ProductPage,
  ProductRepository,
  UpdateProductData,
} from './product.repository.js';

@Injectable()
export class PrismaProductRepository implements ProductRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateProductData): Promise<Product> {
    const record = await this.prisma.product.create({
      data: {
        name: data.name,
        sku: data.sku,
        price: data.price,
        stock: data.stock,
        categoryId: data.categoryId,
        isActive: data.isActive,
      },
    });
    return toProduct(record);
  }

  async findAll(filter?: ProductFilter): Promise<ProductPage> {
    const where = {
      ...(filter?.categoryId !== undefined
        ? { categoryId: filter.categoryId }
        : {}),
      ...(filter?.isActive !== undefined ? { isActive: filter.isActive } : {}),
      ...(filter?.minPrice !== undefined || filter?.maxPrice !== undefined
        ? {
            price: {
              ...(filter.minPrice !== undefined
                ? { gte: filter.minPrice }
                : {}),
              ...(filter.maxPrice !== undefined
                ? { lte: filter.maxPrice }
                : {}),
            },
          }
        : {}),
      ...(filter?.q ? { name: { contains: filter.q } } : {}),
    };
    const orderBy = {
      [filter?.sortField ?? 'name']: filter?.sortDirection ?? 'asc',
    };

    const [records, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        orderBy,
        skip: filter?.skip,
        take: filter?.take,
      }),
      this.prisma.product.count({ where }),
    ]);

    return { items: records.map(toProduct), total };
  }

  async findById(id: string): Promise<Product | null> {
    const record = await this.prisma.product.findUnique({ where: { id } });
    return record ? toProduct(record) : null;
  }

  async findBySku(sku: string): Promise<Product | null> {
    const record = await this.prisma.product.findUnique({ where: { sku } });
    return record ? toProduct(record) : null;
  }

  async update(id: string, data: UpdateProductData): Promise<Product | null> {
    try {
      const record = await this.prisma.product.update({
        where: { id },
        data: {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.sku !== undefined ? { sku: data.sku } : {}),
          ...(data.price !== undefined ? { price: data.price } : {}),
          ...(data.stock !== undefined ? { stock: data.stock } : {}),
          ...(data.categoryId !== undefined
            ? { categoryId: data.categoryId }
            : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        },
      });
      return toProduct(record);
    } catch (error) {
      if (isRecordNotFound(error)) {
        return null;
      }
      throw error;
    }
  }
}

function toProduct(record: {
  id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  categoryId: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): Product {
  return {
    id: record.id,
    name: record.name,
    sku: record.sku,
    price: record.price,
    stock: record.stock,
    categoryId: record.categoryId,
    isActive: record.isActive,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}
