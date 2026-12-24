import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';
import { CATEGORY_REPOSITORY } from './repositories/category.repository.js';
import { PrismaCategoryRepository } from './repositories/prisma-category.repository.js';
import { PrismaProductRepository } from './repositories/prisma-product.repository.js';
import { PRODUCT_REPOSITORY } from './repositories/product.repository.js';

@Module({
  imports: [PrismaModule],
  controllers: [CategoriesController, ProductsController],
  providers: [
    CategoriesService,
    ProductsService,
    {
      provide: CATEGORY_REPOSITORY,
      useClass: PrismaCategoryRepository,
    },
    {
      provide: PRODUCT_REPOSITORY,
      useClass: PrismaProductRepository,
    },
  ],
  exports: [CategoriesService, ProductsService, PRODUCT_REPOSITORY],
})
export class CatalogModule {}
