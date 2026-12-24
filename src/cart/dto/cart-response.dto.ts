import { ApiProperty } from '@nestjs/swagger';

export class CartItemResponseDto {
  @ApiProperty({ format: 'uuid' })
  productId: string;

  @ApiProperty({ example: 'Wireless Mouse' })
  name: string;

  @ApiProperty({ example: 'MOUSE-WL-01' })
  sku: string;

  @ApiProperty({ type: 'integer', example: 2 })
  quantity: number;

  @ApiProperty({
    type: 'integer',
    example: 49900,
    description: 'Unit price in piasters/cents from the catalog',
  })
  unitPrice: number;

  @ApiProperty({
    type: 'integer',
    example: 99800,
    description: 'unitPrice × quantity, computed on the server',
  })
  lineTotal: number;
}

export class CartResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ type: [CartItemResponseDto] })
  items: CartItemResponseDto[];

  @ApiProperty({
    type: 'integer',
    example: 99800,
    description: 'Sum of line totals, computed on the server',
  })
  total: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}
