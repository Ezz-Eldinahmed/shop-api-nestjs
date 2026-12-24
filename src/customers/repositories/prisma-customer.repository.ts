import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CustomerRole, type Customer } from '../entities/customer.entity.js';
import type {
  CreateCustomerData,
  CustomerListQuery,
  CustomerPage,
  CustomerRepository,
} from './customer.repository.js';

@Injectable()
export class PrismaCustomerRepository implements CustomerRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateCustomerData): Promise<Customer> {
    const record = await this.prisma.user.create({
      data: {
        email: data.email,
        name: data.name,
        passwordHash: data.passwordHash,
        role: data.role,
      },
    });
    return toCustomer(record);
  }

  async findAll(query?: CustomerListQuery): Promise<CustomerPage> {
    const where = {};
    const [records, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: query?.skip,
        take: query?.take,
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items: records.map(toCustomer), total };
  }

  async findById(id: string): Promise<Customer | null> {
    const record = await this.prisma.user.findUnique({ where: { id } });
    return record ? toCustomer(record) : null;
  }

  async findByEmail(email: string): Promise<Customer | null> {
    const record = await this.prisma.user.findUnique({ where: { email } });
    return record ? toCustomer(record) : null;
  }
}

function toCustomer(record: {
  id: string;
  email: string;
  name: string;
  role: string;
  createdAt: Date;
  updatedAt: Date;
}): Customer {
  return {
    id: record.id,
    email: record.email,
    name: record.name,
    role: record.role === 'admin' ? CustomerRole.ADMIN : CustomerRole.CUSTOMER,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}
