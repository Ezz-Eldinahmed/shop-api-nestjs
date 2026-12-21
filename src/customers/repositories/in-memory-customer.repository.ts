import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Customer } from '../entities/customer.entity.js';
import type { CreateCustomerData, CustomerRepository } from './customer.repository.js';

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

  async findAll(): Promise<Customer[]> {
    return Array.from(this.store.values());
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
