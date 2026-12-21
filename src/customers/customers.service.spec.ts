import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { CustomersService } from './customers.service.js';
import { CustomerRole } from './entities/customer.entity.js';
import { CUSTOMER_REPOSITORY } from './repositories/customer.repository.js';
import { InMemoryCustomerRepository } from './repositories/in-memory-customer.repository.js';

describe('CustomersService', () => {
  let customersService: CustomersService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        CustomersService,
        {
          provide: CUSTOMER_REPOSITORY,
          useClass: InMemoryCustomerRepository,
        },
      ],
    }).compile();

    customersService = moduleRef.get(CustomersService);
  });

  it('registers a customer with default customer role and retrieves it', async () => {
    const created = await customersService.register({
      email: 'Alice@Example.com',
      name: 'Alice Smith',
    });

    expect(created.id).toBeDefined();
    expect(created.email).toBe('alice@example.com');
    expect(created.role).toBe(CustomerRole.CUSTOMER);

    const list = await customersService.findAll();
    expect(list).toHaveLength(1);

    const fetched = await customersService.findOne(created.id);
    expect(fetched.email).toBe('alice@example.com');
  });

  it('registers an admin when role is explicitly provided', async () => {
    const admin = await customersService.register({
      email: 'admin@example.com',
      name: 'Admin User',
      role: CustomerRole.ADMIN,
    });

    expect(admin.role).toBe(CustomerRole.ADMIN);
  });

  it('rejects duplicate email addresses regardless of case', async () => {
    await customersService.register({
      email: 'user@example.com',
      name: 'User One',
    });

    await expect(
      customersService.register({
        email: 'USER@example.com',
        name: 'User Two',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('throws NotFoundException when customer does not exist', async () => {
    await expect(
      customersService.findOne('550e8400-e29b-41d4-a716-446655440000'),
    ).rejects.toThrow(NotFoundException);
  });
});
