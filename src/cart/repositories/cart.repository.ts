import type { Cart } from '../entities/cart.entity.js';

export const CART_REPOSITORY = Symbol('CART_REPOSITORY');

export interface CartRepository {
  getOrCreateForCurrentUser(): Promise<Cart>;
  addItem(productId: string, quantity: number): Promise<Cart>;
  updateItemQuantity(productId: string, quantity: number): Promise<Cart | null>;
  removeItem(productId: string): Promise<Cart | null>;
}
