import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Customer } from '../entities/customer.entity.js';
import type {
  CreateCustomerData,
  CustomerListQuery,
  CustomerPage,
  CustomerRepository,
} from './customer.repository.js';

@Injectable()
export class InMemoryCustomerRepository implements CustomerRepository {
  private readonly store = new Map<string, Customer>();

  async create(data: CreateCustomerData): Promise<Customer> {
    const now = new Date();
    const customer: Customer = {
      id: randomUUID(),
      email: data.email,
      name: data.name,
      role: data.role,
      createdAt: now,
      updatedAt: now,
    };
    this.store.set(customer.id, customer);
    return customer;
  }

  async findAll(query?: CustomerListQuery): Promise<CustomerPage> {
    const items = Array.from(this.store.values());
    const skip = query?.skip ?? 0;
    const take = query?.take ?? items.length;
    return { items: items.slice(skip, skip + take), total: items.length };
  }

  async findById(id: string): Promise<Customer | null> {
    return this.store.get(id) ?? null;
  }

  async findByEmail(email: string): Promise<Customer | null> {
    const normalized = email.trim().toLowerCase();
    for (const customer of this.store.values()) {
      if (customer.email.toLowerCase() === normalized) {
        return customer;
      }
    }
    return null;
  }
}
