import { Injectable } from '@nestjs/common';
import { RequestContextService } from '../../common/request-context/request-context.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { Cart, CartItem, CartProduct } from '../entities/cart.entity.js';
import type { CartRepository } from './cart.repository.js';

const cartInclude = {
  items: {
    include: { product: true },
    orderBy: { createdAt: 'asc' as const },
  },
};

@Injectable()
export class PrismaCartRepository implements CartRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestContext: RequestContextService,
  ) {}

  async getOrCreateForCurrentUser(): Promise<Cart> {
    const userId = this.requestContext.requireUserId();
    const cart = await this.prisma.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
      include: cartInclude,
    });
    return toCart(cart);
  }

  async addItem(productId: string, quantity: number): Promise<Cart> {
    const cart = await this.getOrCreateForCurrentUser();
    const existing = cart.items.find((item) => item.productId === productId);

    if (existing) {
      await this.prisma.cartItem.update({
        where: { cartId_productId: { cartId: cart.id, productId } },
        data: { quantity: existing.quantity + quantity },
      });
    } else {
      await this.prisma.cartItem.create({
        data: { cartId: cart.id, productId, quantity },
      });
    }

    return this.getOrCreateForCurrentUser();
  }

  async updateItemQuantity(
    productId: string,
    quantity: number,
  ): Promise<Cart | null> {
    const userId = this.requestContext.requireUserId();
    const item = await this.prisma.cartItem.findFirst({
      where: { productId, cart: { userId } },
    });
    if (!item) {
      return null;
    }

    await this.prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity },
    });
    return this.getOrCreateForCurrentUser();
  }

  async removeItem(productId: string): Promise<Cart | null> {
    const userId = this.requestContext.requireUserId();
    const item = await this.prisma.cartItem.findFirst({
      where: { productId, cart: { userId } },
    });
    if (!item) {
      return null;
    }

    await this.prisma.cartItem.delete({ where: { id: item.id } });
    return this.getOrCreateForCurrentUser();
  }
}

function toCart(record: {
  id: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  items: Array<{
    id: string;
    productId: string;
    quantity: number;
    createdAt: Date;
    updatedAt: Date;
    product: CartProduct;
  }>;
}): Cart {
  return {
    id: record.id,
    userId: record.userId,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    items: record.items.map(toCartItem),
  };
}

function toCartItem(record: {
  id: string;
  productId: string;
  quantity: number;
  createdAt: Date;
  updatedAt: Date;
  product: CartProduct;
}): CartItem {
  return {
    id: record.id,
    productId: record.productId,
    quantity: record.quantity,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    product: {
      id: record.product.id,
      name: record.product.name,
      sku: record.product.sku,
      price: record.product.price,
      stock: record.product.stock,
      isActive: record.product.isActive,
    },
  };
}
