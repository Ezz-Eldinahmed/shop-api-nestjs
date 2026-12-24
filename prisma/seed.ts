import 'dotenv/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import * as argon2 from 'argon2';
import { PrismaClient, UserRole } from '../src/generated/prisma/client.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL environment variable is required');
}

const adapter = new PrismaMariaDb(databaseUrl);
const prisma = new PrismaClient({ adapter });

const CATEGORIES = [
  { name: 'Electronics', description: 'Phones, laptops, and audio gear' },
  { name: 'Apparel', description: 'Clothing, footwear, and accessories' },
  { name: 'Home & Kitchen', description: 'Appliances, cookware, and decor' },
  { name: 'Books', description: 'Fiction, technical, and reference books' },
  { name: 'Sports & Outdoors', description: 'Fitness and outdoor equipment' },
];

async function main() {
  const passwordHash = await argon2.hash('Password123!');

  // 1 admin
  await prisma.user.upsert({
    where: { email: 'admin@shop.local' },
    update: { name: 'Shop Admin', role: UserRole.admin, passwordHash },
    create: {
      email: 'admin@shop.local',
      name: 'Shop Admin',
      passwordHash,
      role: UserRole.admin,
    },
  });

  // 20 customers
  for (let i = 1; i <= 20; i++) {
    const email = `customer${i}@shop.local`;
    await prisma.user.upsert({
      where: { email },
      update: { name: `Customer ${i}`, role: UserRole.customer, passwordHash },
      create: {
        email,
        name: `Customer ${i}`,
        passwordHash,
        role: UserRole.customer,
      },
    });
  }

  // 5 categories
  const categoryRecords = [];
  for (const cat of CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { name: cat.name },
      update: { description: cat.description, isActive: true },
      create: {
        name: cat.name,
        description: cat.description,
        isActive: true,
      },
    });
    categoryRecords.push(record);
  }

  // 50 products (10 per category)
  for (let cIdx = 0; cIdx < categoryRecords.length; cIdx++) {
    const category = categoryRecords[cIdx];
    for (let pIdx = 1; pIdx <= 10; pIdx++) {
      const num = String(pIdx).padStart(2, '0');
      const sku = `CAT${cIdx + 1}-PROD-${num}`;
      const name = `${category.name} Item ${num}`;
      const price = (cIdx + 1) * 10000 + pIdx * 500;
      const stock = pIdx * 5;

      await prisma.product.upsert({
        where: { sku },
        update: {
          name,
          price,
          stock,
          categoryId: category.id,
          isActive: true,
        },
        create: {
          name,
          sku,
          price,
          stock,
          categoryId: category.id,
          isActive: true,
        },
      });
    }
  }
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
