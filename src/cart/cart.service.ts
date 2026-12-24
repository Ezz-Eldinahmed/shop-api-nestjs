import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../catalog/repositories/product.repository.js';
import type { AddCartItemDto } from './dto/add-cart-item.dto.js';
import type { CartResponseDto } from './dto/cart-response.dto.js';
import type { UpdateCartItemDto } from './dto/update-cart-item.dto.js';
import type { Cart } from './entities/cart.entity.js';
import {
  CART_REPOSITORY,
  type CartRepository,
} from './repositories/cart.repository.js';

@Injectable()
export class CartService {
  constructor(
    @Inject(CART_REPOSITORY)
    private readonly cartRepository: CartRepository,
    @Inject(PRODUCT_REPOSITORY)
    private readonly productRepository: ProductRepository,
  ) {}

  async getCart(): Promise<CartResponseDto> {
    const cart = await this.cartRepository.getOrCreateForCurrentUser();
    return toCartResponse(cart);
  }

  async addItem(dto: AddCartItemDto): Promise<CartResponseDto> {
    const product = await this.productRepository.findById(dto.productId);
    if (!product) {
      throw new NotFoundException(`Product "${dto.productId}" not found`);
    }
    if (!product.isActive) {
      throw new BadRequestException('Inactive products cannot be added to the cart');
    }

    const cart = await this.cartRepository.getOrCreateForCurrentUser();
    const existing = cart.items.find((item) => item.productId === dto.productId);
    const nextQuantity = (existing?.quantity ?? 0) + dto.quantity;
    if (nextQuantity > 10) {
      throw new BadRequestException('Quantity per line must be between 1 and 10');
    }

    const updated = await this.cartRepository.addItem(dto.productId, dto.quantity);
    return toCartResponse(updated);
  }

  async updateItem(
    productId: string,
    dto: UpdateCartItemDto,
  ): Promise<CartResponseDto> {
    const updated = await this.cartRepository.updateItemQuantity(
      productId,
      dto.quantity,
    );
    if (!updated) {
      throw new NotFoundException(`Cart item for product "${productId}" not found`);
    }
    return toCartResponse(updated);
  }

  async removeItem(productId: string): Promise<CartResponseDto> {
    const updated = await this.cartRepository.removeItem(productId);
    if (!updated) {
      throw new NotFoundException(`Cart item for product "${productId}" not found`);
    }
    return toCartResponse(updated);
  }
}

export function toCartResponse(cart: Cart): CartResponseDto {
  const items = cart.items.map((item) => {
    const unitPrice = item.product.price;
    return {
      productId: item.productId,
      name: item.product.name,
      sku: item.product.sku,
      quantity: item.quantity,
      unitPrice,
      lineTotal: unitPrice * item.quantity,
    };
  });

  return {
    id: cart.id,
    items,
    total: items.reduce((sum, item) => sum + item.lineTotal, 0),
    createdAt: cart.createdAt,
    updatedAt: cart.updatedAt,
  };
}
