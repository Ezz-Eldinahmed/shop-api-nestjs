-- CreateIndex
CREATE INDEX `categories_createdAt_idx` ON `categories`(`createdAt`);

-- CreateIndex
CREATE INDEX `orders_createdAt_idx` ON `orders`(`createdAt`);

-- CreateIndex
CREATE INDEX `orders_userId_createdAt_idx` ON `orders`(`userId`, `createdAt`);

-- CreateIndex
CREATE INDEX `products_price_idx` ON `products`(`price`);

-- CreateIndex
CREATE INDEX `products_name_idx` ON `products`(`name`);

-- CreateIndex
CREATE INDEX `products_createdAt_idx` ON `products`(`createdAt`);

-- CreateIndex
CREATE INDEX `users_createdAt_idx` ON `users`(`createdAt`);
