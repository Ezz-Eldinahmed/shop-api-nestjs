export interface Product {
  id: string;
  name: string;
  sku: string;
  /** Price in piasters/cents (positive integer). */
  price: number;
  stock: number;
  categoryId: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
