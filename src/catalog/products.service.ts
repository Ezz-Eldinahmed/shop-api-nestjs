import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  pageQuery,
  pageResult,
  type Page,
} from '../common/dto/pagination.dto.js';
import { CategoriesService } from './categories.service.js';
import type { CreateProductDto } from './dto/create-product.dto.js';
import {
  ProductSort,
  type ListProductsQueryDto,
} from './dto/list-products-query.dto.js';
import type { UpdateProductDto } from './dto/update-product.dto.js';
import type { Product } from './entities/product.entity.js';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from './repositories/product.repository.js';

@Injectable()
export class ProductsService {
  constructor(
    @Inject(PRODUCT_REPOSITORY)
    private readonly productRepository: ProductRepository,
    private readonly categoriesService: CategoriesService,
  ) {}

  async create(dto: CreateProductDto): Promise<Product> {
    await this.categoriesService.findOne(dto.categoryId);

    const existingSku = await this.productRepository.findBySku(dto.sku);
    if (existingSku) {
      throw new ConflictException(
        `Product with SKU "${dto.sku}" already exists`,
      );
    }

    return this.productRepository.create({
      name: dto.name.trim(),
      sku: dto.sku,
      price: dto.price,
      stock: dto.stock,
      categoryId: dto.categoryId,
      isActive: dto.isActive ?? true,
    });
  }

  async findAll(query?: ListProductsQueryDto): Promise<Page<Product>> {
    const paging = pageQuery(query);
    const sort = parseProductSort(query?.sort);
    const result = await this.productRepository.findAll({
      categoryId: query?.categoryId,
      isActive: query?.isActive,
      minPrice: query?.minPrice,
      maxPrice: query?.maxPrice,
      q: query?.q?.trim() || undefined,
      sortField: sort.field,
      sortDirection: sort.direction,
      skip: paging.skip,
      take: paging.limit,
    });
    return pageResult(result.items, result.total, paging);
  }

  async findOne(id: string): Promise<Product> {
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new NotFoundException(`Product "${id}" not found`);
    }
    return product;
  }

  async update(id: string, dto: UpdateProductDto): Promise<Product> {
    const current = await this.findOne(id);

    if (dto.categoryId !== undefined && dto.categoryId !== current.categoryId) {
      await this.categoriesService.findOne(dto.categoryId);
    }

    if (dto.sku !== undefined && dto.sku !== current.sku) {
      const existingSku = await this.productRepository.findBySku(dto.sku);
      if (existingSku && existingSku.id !== current.id) {
        throw new ConflictException(
          `Product with SKU "${dto.sku}" already exists`,
        );
      }
    }

    const updated = await this.productRepository.update(id, {
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      ...(dto.sku !== undefined ? { sku: dto.sku } : {}),
      ...(dto.price !== undefined ? { price: dto.price } : {}),
      ...(dto.stock !== undefined ? { stock: dto.stock } : {}),
      ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
    });

    if (!updated) {
      throw new NotFoundException(`Product "${id}" not found`);
    }
    return updated;
  }
}

function parseProductSort(sort?: ProductSort): {
  field: 'name' | 'price' | 'createdAt';
  direction: 'asc' | 'desc';
} {
  switch (sort) {
    case ProductSort.NAME_DESC:
      return { field: 'name', direction: 'desc' };
    case ProductSort.PRICE_ASC:
      return { field: 'price', direction: 'asc' };
    case ProductSort.PRICE_DESC:
      return { field: 'price', direction: 'desc' };
    case ProductSort.CREATED_AT_ASC:
      return { field: 'createdAt', direction: 'asc' };
    case ProductSort.CREATED_AT_DESC:
      return { field: 'createdAt', direction: 'desc' };
    default:
      return { field: 'name', direction: 'asc' };
  }
}
