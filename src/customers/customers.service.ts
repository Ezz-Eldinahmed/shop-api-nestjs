import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { RegisterCustomerDto } from './dto/register-customer.dto.js';
import { CustomerRole, type Customer } from './entities/customer.entity.js';
import {
  CUSTOMER_REPOSITORY,
  type CustomerRepository,
} from './repositories/customer.repository.js';

@Injectable()
export class CustomersService {
  constructor(
    @Inject(CUSTOMER_REPOSITORY)
    private readonly customerRepository: CustomerRepository,
  ) {}

  async register(dto: RegisterCustomerDto): Promise<Customer> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.customerRepository.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictException(`Customer with email "${normalizedEmail}" already exists`);
    }

    return this.customerRepository.create({
      email: normalizedEmail,
      name: dto.name.trim(),
      role: dto.role ?? CustomerRole.CUSTOMER,
    });
  }

  async findAll(): Promise<Customer[]> {
    return this.customerRepository.findAll();
  }

  async findOne(id: string): Promise<Customer> {
    const customer = await this.customerRepository.findById(id);
    if (!customer) {
      throw new NotFoundException(`Customer "${id}" not found`);
    }
    return customer;
  }
}
