import { Module } from '@nestjs/common';
import { CustomersController } from './customers.controller.js';
import { CustomersService } from './customers.service.js';
import { CUSTOMER_REPOSITORY } from './repositories/customer.repository.js';
import { InMemoryCustomerRepository } from './repositories/in-memory-customer.repository.js';

@Module({
  controllers: [CustomersController],
  providers: [
    CustomersService,
    {
      provide: CUSTOMER_REPOSITORY,
      useClass: InMemoryCustomerRepository,
    },
  ],
  exports: [CustomersService],
})
export class CustomersModule {}
