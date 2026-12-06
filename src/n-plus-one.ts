import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { postgresOptions } from './database-options';
import { Product } from './catalog/entities';

async function compareQueries() {
  const database = new DataSource({ ...postgresOptions(), logging: ['query'] });
  await database.initialize();
  try {
    const products = database.getRepository(Product);
    // До: запрос за списком и отдельный запрос за категорией каждой строки.
    console.log('До оптимизации');
    const rows = await products.find({ take: 5, order: { id: 'ASC' } });
    for (const row of rows) {
      await products.createQueryBuilder().relation(Product, 'category').of(row).loadOne();
    }
    console.log(`Ожидаемое число SELECT: ${1 + rows.length}`);

    // После: одним SELECT получаем тот же ограниченный список и категории.
    console.log('После оптимизации');
    const joined = await products.createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .orderBy('product.id', 'ASC')
      .limit(5)
      .getMany();
    console.log(`Ожидаемое число SELECT: 1. Получено товаров: ${joined.length}`);
  } finally {
    await database.destroy();
  }
}

void compareQueries().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
