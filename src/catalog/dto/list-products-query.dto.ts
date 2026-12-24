import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto.js';

export enum ProductSort {
  NAME_ASC = 'name',
  NAME_DESC = '-name',
  PRICE_ASC = 'price',
  PRICE_DESC = '-price',
  CREATED_AT_ASC = 'createdAt',
  CREATED_AT_DESC = '-createdAt',
}

export class ListProductsQueryDto extends PaginationDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Filter products by category ID',
  })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({
    type: Boolean,
    description: 'Filter products by active status',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    description: 'Minimum unit price in piasters/cents',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    description: 'Maximum unit price in piasters/cents',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional({ description: 'Search product name' })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ enum: ProductSort, default: ProductSort.NAME_ASC })
  @IsOptional()
  @IsEnum(ProductSort)
  sort?: ProductSort;
}
