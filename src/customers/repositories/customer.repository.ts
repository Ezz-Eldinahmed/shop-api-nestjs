import type { Customer, CustomerRole } from '../entities/customer.entity.js';

export const CUSTOMER_REPOSITORY = Symbol('CUSTOMER_REPOSITORY');

export interface CreateCustomerData {
  email: string;
  name: string;
  passwordHash: string;
  role: CustomerRole;
}

export interface CustomerPage {
  items: Customer[];
  total: number;
}

export interface CustomerListQuery {
  skip?: number;
  take?: number;
}

export interface CustomerRepository {
  create(data: CreateCustomerData): Promise<Customer>;
  findAll(query?: CustomerListQuery): Promise<CustomerPage>;
  findById(id: string): Promise<Customer | null>;
  findByEmail(email: string): Promise<Customer | null>;
}
