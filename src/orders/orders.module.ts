import { Module } from '@nestjs/common';
import { CartModule } from '../cart/cart.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { MeController } from './me.controller.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';
import { ORDER_REPOSITORY } from './repositories/order.repository.js';
import { PrismaOrderRepository } from './repositories/prisma-order.repository.js';

@Module({
  imports: [PrismaModule, CartModule],
  controllers: [OrdersController, MeController],
  providers: [
    OrdersService,
    {
      provide: ORDER_REPOSITORY,
      useClass: PrismaOrderRepository,
    },
  ],
})
export class OrdersModule {}
