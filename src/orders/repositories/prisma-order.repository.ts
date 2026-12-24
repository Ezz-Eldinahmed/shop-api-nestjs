import { ConflictException, Injectable } from '@nestjs/common';
import { RequestContextService } from '../../common/request-context/request-context.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  OrderStatus,
  type Order,
  type OrderItem,
} from '../entities/order.entity.js';
import type {
  OrderListQuery,
  OrderPage,
  OrderRepository,
  PlaceOrderData,
} from './order.repository.js';

const orderInclude = {
  items: {
    orderBy: { createdAt: 'asc' as const },
    include: { product: { select: { name: true } } },
  },
};

@Injectable()
export class PrismaOrderRepository implements OrderRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestContext: RequestContextService,
  ) {}

  async placeFromCart(data: PlaceOrderData): Promise<Order> {
    const userId = this.requestContext.requireUserId();

    const order = await this.prisma.$transaction(async (tx) => {
      for (const item of data.items) {
        const updated = await tx.product.updateMany({
          where: {
            id: item.productId,
            isActive: true,
            stock: { gte: item.quantity },
          },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count !== 1) {
          throw new ConflictException(
            `Insufficient stock for product "${item.productId}"`,
          );
        }
      }

      const created = await tx.order.create({
        data: {
          userId,
          totalAmount: data.totalAmount,
          items: {
            create: data.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
            })),
          },
        },
        include: orderInclude,
      });

      await tx.cartItem.deleteMany({
        where: { cartId: data.cartId, cart: { userId } },
      });

      return created;
    });

    return toOrder(order);
  }

  async findMany(query?: OrderListQuery, ownerId?: string): Promise<OrderPage> {
    const where = ownerId ? { userId: ownerId } : {};
    const [records, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: orderInclude,
        orderBy: { createdAt: 'desc' },
        skip: query?.skip,
        take: query?.take,
      }),
      this.prisma.order.count({ where }),
    ]);
    return { items: records.map(toOrder), total };
  }

  async findById(id: string, ownerId?: string): Promise<Order | null> {
    const record = await this.prisma.order.findFirst({
      where: ownerId ? { id, userId: ownerId } : { id },
      include: orderInclude,
    });
    return record ? toOrder(record) : null;
  }

  async cancelPending(id: string, ownerId?: string): Promise<Order | null> {
    const cancelled = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: ownerId ? { id, userId: ownerId } : { id },
        include: orderInclude,
      });
      if (!order) {
        return null;
      }
      if (order.status !== OrderStatus.PENDING_PAYMENT) {
        throw new ConflictException(
          'Only pending_payment orders can be cancelled',
        );
      }

      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }

      return tx.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.CANCELLED },
        include: orderInclude,
      });
    });

    return cancelled ? toOrder(cancelled) : null;
  }
}

function toOrder(record: {
  id: string;
  userId: string;
  status: string;
  totalAmount: number;
  createdAt: Date;
  updatedAt: Date;
  items: Array<{
    id: string;
    productId: string;
    quantity: number;
    unitPrice: number;
    createdAt: Date;
    product: { name: string };
  }>;
}): Order {
  return {
    id: record.id,
    userId: record.userId,
    status: record.status as OrderStatus,
    totalAmount: record.totalAmount,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    items: record.items.map(toOrderItem),
  };
}

function toOrderItem(record: {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  createdAt: Date;
  product: { name: string };
}): OrderItem {
  return {
    id: record.id,
    productId: record.productId,
    productName: record.product.name,
    quantity: record.quantity,
    unitPrice: record.unitPrice,
    createdAt: record.createdAt,
  };
}
