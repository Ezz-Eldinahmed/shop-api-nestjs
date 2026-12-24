import type { Order } from '../entities/order.entity.js';

export const ORDER_REPOSITORY = Symbol('ORDER_REPOSITORY');

export interface PlaceOrderItemData {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface PlaceOrderData {
  cartId: string;
  totalAmount: number;
  items: PlaceOrderItemData[];
}

export interface OrderPage {
  items: Order[];
  total: number;
}

export interface OrderListQuery {
  skip?: number;
  take?: number;
}

export interface OrderRepository {
  placeFromCart(data: PlaceOrderData): Promise<Order>;
  findMany(query?: OrderListQuery, ownerId?: string): Promise<OrderPage>;
  findById(id: string, ownerId?: string): Promise<Order | null>;
  cancelPending(id: string, ownerId?: string): Promise<Order | null>;
}
