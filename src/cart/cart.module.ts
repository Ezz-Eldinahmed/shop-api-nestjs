import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { CartController } from './cart.controller.js';
import { CartService } from './cart.service.js';
import { CART_REPOSITORY } from './repositories/cart.repository.js';
import { PrismaCartRepository } from './repositories/prisma-cart.repository.js';

@Module({
  imports: [PrismaModule, CatalogModule],
  controllers: [CartController],
  providers: [
    CartService,
    {
      provide: CART_REPOSITORY,
      useClass: PrismaCartRepository,
    },
  ],
  exports: [CART_REPOSITORY, CartService],
})
export class CartModule {}
