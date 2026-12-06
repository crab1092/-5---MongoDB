import { DataSourceOptions } from 'typeorm';
import { Category, Product } from './catalog/entities';
import { Catalog1700000000000 } from './migrations/1700000000000-catalog';

export function postgresOptions(url = process.env.DATABASE_URL): DataSourceOptions {
  if (!url) throw new Error('DATABASE_URL is required');
  return {
    type: 'postgres',
    url,
    entities: [Category, Product],
    migrations: [Catalog1700000000000],
    synchronize: false,
  };
}
