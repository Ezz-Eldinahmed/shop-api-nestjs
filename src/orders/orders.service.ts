import {
  BadRequestException,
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
import {
  CART_REPOSITORY,
  type CartRepository,
} from '../cart/repositories/cart.repository.js';
import type { AuthUser } from '../auth/auth-user.js';
import type { OrderResponseDto } from './dto/order-response.dto.js';
import type { Order } from './entities/order.entity.js';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from './repositories/order.repository.js';

@Injectable()
export class OrdersService {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orderRepository: OrderRepository,
    @Inject(CART_REPOSITORY)
    private readonly cartRepository: CartRepository,
  ) {}

  async place(): Promise<OrderResponseDto> {
    const cart = await this.cartRepository.getOrCreateForCurrentUser();
    if (cart.items.length === 0) {
      throw new BadRequestException('Cannot place an order with an empty cart');
    }

    const items = cart.items.map((item) => {
      if (!item.product.isActive) {
        throw new BadRequestException(
          `Product "${item.productId}" is inactive and cannot be ordered`,
        );
      }
      if (item.product.stock < item.quantity) {
        throw new ConflictException(
          `Insufficient stock for product "${item.productId}"`,
        );
      }
      return {
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.product.price,
      };
    });

    const totalAmount = items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );

    const order = await this.orderRepository.placeFromCart({
      cartId: cart.id,
      totalAmount,
      items,
    });
    return toOrderResponse(order);
  }

  async findMine(
    user: AuthUser,
    query?: PaginationDto,
  ): Promise<Page<OrderResponseDto>> {
    const paging = pageQuery(query);
    const orders = await this.orderRepository.findMany(
      {
        skip: paging.skip,
        take: paging.limit,
      },
      user.id,
    );
    return pageResult(orders.items.map(toOrderResponse), orders.total, paging);
  }

  async findVisible(
    user: AuthUser,
    query?: PaginationDto,
  ): Promise<Page<OrderResponseDto>> {
    const paging = pageQuery(query);
    const orders = await this.orderRepository.findMany(
      {
        skip: paging.skip,
        take: paging.limit,
      },
      this.ownerScope(user),
    );
    return pageResult(orders.items.map(toOrderResponse), orders.total, paging);
  }

  async findOne(user: AuthUser, id: string): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findById(
      id,
      this.ownerScope(user),
    );
    if (!order) {
      throw new NotFoundException(`Order "${id}" not found`);
    }
    return toOrderResponse(order);
  }

  async cancel(user: AuthUser, id: string): Promise<OrderResponseDto> {
    const order = await this.orderRepository.cancelPending(
      id,
      this.ownerScope(user),
    );
    if (!order) {
      throw new NotFoundException(`Order "${id}" not found`);
    }
    return toOrderResponse(order);
  }

  private ownerScope(user: AuthUser): string | undefined {
    return user.role === 'admin' ? undefined : user.id;
  }
}

export function toOrderResponse(order: Order): OrderResponseDto {
  return {
    id: order.id,
    status: order.status,
    totalAmount: order.totalAmount,
    items: order.items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.unitPrice * item.quantity,
    })),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}
