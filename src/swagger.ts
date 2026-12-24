import type { INestApplication } from '@nestjs/common';
import {
  DocumentBuilder,
  SwaggerModule,
  type OpenAPIObject,
} from '@nestjs/swagger';
import { PaginationDto } from './common/dto/pagination.dto.js';
import { PaginationMetaDto } from './common/dto/pagination-meta.dto.js';
import { PaginatedCategoriesResponseDto } from './catalog/dto/paginated-categories-response.dto.js';
import { PaginatedProductsResponseDto } from './catalog/dto/paginated-products-response.dto.js';
import { PaginatedCustomersResponseDto } from './customers/dto/paginated-customers-response.dto.js';
import { PaginatedOrdersResponseDto } from './orders/dto/paginated-orders-response.dto.js';
import { AuthTokensResponseDto } from './auth/dto/auth-tokens-response.dto.js';
import { LoginDto } from './auth/dto/login.dto.js';
import { RefreshTokenDto } from './auth/dto/refresh-token.dto.js';
import { RegisterDto } from './auth/dto/register.dto.js';

export function setupSwagger(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Shop API')
    .setDescription(
      'Online shop REST API. Public routes need no token. Other routes use Authorize with a Bearer access token. Admin routes also require the admin role.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    extraModels: [
      PaginationDto,
      PaginationMetaDto,
      PaginatedCategoriesResponseDto,
      PaginatedProductsResponseDto,
      PaginatedCustomersResponseDto,
      PaginatedOrdersResponseDto,
      RegisterDto,
      LoginDto,
      RefreshTokenDto,
      AuthTokensResponseDto,
    ],
  });
  SwaggerModule.setup('docs', app, document);
  return document;
}
