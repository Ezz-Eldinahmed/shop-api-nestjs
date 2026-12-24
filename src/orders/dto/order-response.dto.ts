import { ApiProperty } from '@nestjs/swagger';
import { OrderStatus } from '../entities/order.entity.js';

export class OrderItemResponseDto {
  @ApiProperty({ format: 'uuid' })
  productId: string;

  @ApiProperty({ example: 'Wireless Mouse' })
  productName: string;

  @ApiProperty({ type: 'integer', example: 2 })
  quantity: number;

  @ApiProperty({
    type: 'integer',
    example: 49900,
    description: 'Price copied from the catalog at order time',
  })
  unitPrice: number;

  @ApiProperty({ type: 'integer', example: 99800 })
  lineTotal: number;
}

export class OrderResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ enum: OrderStatus, example: OrderStatus.PENDING_PAYMENT })
  status: OrderStatus;

  @ApiProperty({
    type: 'integer',
    example: 99800,
    description: 'Sum of unitPrice × quantity for the order items',
  })
  totalAmount: number;

  @ApiProperty({ type: [OrderItemResponseDto] })
  items: OrderItemResponseDto[];

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;
}
