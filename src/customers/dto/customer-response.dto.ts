import { ApiProperty } from '@nestjs/swagger';
import { CustomerRole } from '../entities/customer.entity.js';

export class CustomerResponseDto {
  @ApiProperty({ format: 'uuid', example: 'a3bb189e-8bf9-3888-9912-ace4e6543002' })
  id: string;

  @ApiProperty({ example: 'alice@example.com' })
  email: string;

  @ApiProperty({ example: 'Alice Smith' })
  name: string;

  @ApiProperty({ enum: CustomerRole, example: CustomerRole.CUSTOMER })
  role: CustomerRole;

  @ApiProperty({ type: String, format: 'date-time', example: '2026-12-17T09:30:00.000Z' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time', example: '2026-12-17T09:30:00.000Z' })
  updatedAt: Date;
}
