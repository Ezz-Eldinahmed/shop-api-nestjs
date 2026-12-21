import type { Customer, CustomerRole } from '../entities/customer.entity.js';

export const CUSTOMER_REPOSITORY = Symbol('CUSTOMER_REPOSITORY');

export interface CreateCustomerData {
  email: string;
  name: string;
  role: CustomerRole;
}

export interface CustomerRepository {
  create(data: CreateCustomerData): Promise<Customer>;
  findAll(): Promise<Customer[]>;
  findById(id: string): Promise<Customer | null>;
  findByEmail(email: string): Promise<Customer | null>;
}
