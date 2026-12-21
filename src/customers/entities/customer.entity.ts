export enum CustomerRole {
  ADMIN = 'admin',
  CUSTOMER = 'customer',
}

export interface Customer {
  id: string;
  email: string;
  name: string;
  role: CustomerRole;
  createdAt: Date;
  updatedAt: Date;
}
