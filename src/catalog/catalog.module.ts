import { Module } from '@nestjs/common';
import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';
import { CATEGORY_REPOSITORY } from './repositories/category.repository.js';
import { InMemoryCategoryRepository } from './repositories/in-memory-category.repository.js';
import { InMemoryProductRepository } from './repositories/in-memory-product.repository.js';
import { PRODUCT_REPOSITORY } from './repositories/product.repository.js';

@Module({
  controllers: [CategoriesController, ProductsController],
  providers: [
    CategoriesService,
    ProductsService,
    {
      provide: CATEGORY_REPOSITORY,
      useClass: InMemoryCategoryRepository,
    },
    {
      provide: PRODUCT_REPOSITORY,
      useClass: InMemoryProductRepository,
    },
  ],
  exports: [CategoriesService, ProductsService],
})
export class CatalogModule {}
