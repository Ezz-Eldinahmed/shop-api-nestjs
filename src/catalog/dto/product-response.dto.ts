import { ApiProperty } from '@nestjs/swagger';

export class ProductResponseDto {
  @ApiProperty({ format: 'uuid', example: '7c9e6679-7425-40de-944b-e07fc1f90ae7' })
  id: string;

  @ApiProperty({ example: 'Wireless Mouse' })
  name: string;

  @ApiProperty({ example: 'MOUSE-WL-01' })
  sku: string;

  @ApiProperty({
    type: 'integer',
    example: 49900,
    description: 'Unit price in piasters/cents (positive integer)',
  })
  price: number;

  @ApiProperty({ type: 'integer', example: 25 })
  stock: number;

  @ApiProperty({ format: 'uuid', example: '550e8400-e29b-41d4-a716-446655440000' })
  categoryId: string;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ type: String, format: 'date-time', example: '2026-12-17T09:30:00.000Z' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time', example: '2026-12-17T09:30:00.000Z' })
  updatedAt: Date;
}
