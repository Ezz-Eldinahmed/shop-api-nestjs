import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ErrorResponseDto } from '../common/dto/error-response.dto.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';
import { PaginatedOrdersResponseDto } from './dto/paginated-orders-response.dto.js';
import { OrdersService } from './orders.service.js';

@ApiTags('Me')
@ApiBearerAuth()
@Controller('me')
export class MeController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get('orders')
  @ApiOperation({
    summary: 'List the current user orders with items and product names',
  })
  @ApiOkResponse({ type: PaginatedOrdersResponseDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  orders(
    @CurrentUser() user: AuthUser,
    @Query() query: PaginationDto,
  ): Promise<PaginatedOrdersResponseDto> {
    return this.ordersService.findMine(user, query);
  }
}
