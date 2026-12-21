import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export const SKU_PATTERN = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;

export class CreateProductDto {
  @ApiProperty({ example: 'Wireless Mouse', minLength: 2, maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(150)
  name: string;

  @ApiProperty({
    example: 'MOUSE-WL-01',
    pattern: SKU_PATTERN.source,
    description: 'Uppercase alphanumeric segments separated by hyphens',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(64)
  @Matches(SKU_PATTERN, {
    message: 'sku must consist of uppercase alphanumeric segments separated by hyphens',
  })
  sku: string;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    example: 49900,
    description: 'Unit price in piasters/cents (positive integer, no decimals)',
  })
  @IsInt()
  @IsPositive()
  price: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    example: 25,
    description: 'Available stock quantity (>= 0)',
  })
  @IsInt()
  @Min(0)
  stock: number;

  @ApiProperty({ format: 'uuid', example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  categoryId: string;

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
