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
  type PaginationDto,
} from '../common/dto/pagination.dto.js';
import type { CreateCategoryDto } from './dto/create-category.dto.js';
import type { UpdateCategoryDto } from './dto/update-category.dto.js';
import type { Category } from './entities/category.entity.js';
import {
  CATEGORY_REPOSITORY,
  type CategoryRepository,
} from './repositories/category.repository.js';

@Injectable()
export class CategoriesService {
  constructor(
    @Inject(CATEGORY_REPOSITORY)
    private readonly categoryRepository: CategoryRepository,
  ) {}

  async create(dto: CreateCategoryDto): Promise<Category> {
    const trimmedName = dto.name.trim();
    const existing = await this.categoryRepository.findByName(trimmedName);
    if (existing) {
      throw new ConflictException(`Category "${trimmedName}" already exists`);
    }

    return this.categoryRepository.create({
      name: trimmedName,
      ...(dto.description !== undefined
        ? { description: dto.description.trim() }
        : {}),
      isActive: dto.isActive ?? true,
    });
  }

  async findAll(query?: PaginationDto): Promise<Page<Category>> {
    const paging = pageQuery(query);
    const result = await this.categoryRepository.findAll({
      skip: paging.skip,
      take: paging.limit,
    });
    return pageResult(result.items, result.total, paging);
  }

  async findOne(id: string): Promise<Category> {
    const category = await this.categoryRepository.findById(id);
    if (!category) {
      throw new NotFoundException(`Category "${id}" not found`);
    }
    return category;
  }

  async update(id: string, dto: UpdateCategoryDto): Promise<Category> {
    const current = await this.findOne(id);

    let normalizedName: string | undefined;
    if (dto.name !== undefined) {
      normalizedName = dto.name.trim();
      const conflict = await this.categoryRepository.findByName(normalizedName);
      if (conflict && conflict.id !== current.id) {
        throw new ConflictException(
          `Category "${normalizedName}" already exists`,
        );
      }
    }

    const updated = await this.categoryRepository.update(id, {
      ...(normalizedName !== undefined ? { name: normalizedName } : {}),
      ...(dto.description !== undefined
        ? { description: dto.description.trim() }
        : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
    });

    if (!updated) {
      throw new NotFoundException(`Category "${id}" not found`);
    }
    return updated;
  }
}
