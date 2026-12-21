import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { CustomerRole } from '../entities/customer.entity.js';

export class RegisterCustomerDto {
  @ApiProperty({ example: 'alice@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Alice Smith', minLength: 2, maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({
    enum: CustomerRole,
    default: CustomerRole.CUSTOMER,
    example: CustomerRole.CUSTOMER,
  })
  @IsOptional()
  @IsEnum(CustomerRole)
  role?: CustomerRole;
}
