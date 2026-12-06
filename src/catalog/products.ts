import {
  Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param,
  ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateProductDto, ProductQueryDto, UpdateProductDto } from './dto';
import { Category, Product } from './entities';

@Injectable()
class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
  ) {}

  list(query: ProductQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const builder = this.products.createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .orderBy('product.price', 'ASC')
      .addOrderBy('product.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);
    if (query.categoryId !== undefined) {
      builder.andWhere('product.categoryId = :categoryId', { categoryId: query.categoryId });
    }
    if (query.maxPrice !== undefined) {
      builder.andWhere('product.price <= :maxPrice', { maxPrice: query.maxPrice });
    }
    return builder.getMany();
  }

  async get(id: number) {
    const product = await this.products.findOne({ where: { id }, relations: { category: true } });
    if (!product) throw new NotFoundException('Товар не найден');
    return product;
  }

  private async ensureCategory(id: number) {
    if (!await this.categories.existsBy({ id })) {
      throw new NotFoundException('Категория не найдена');
    }
  }

  async create(dto: CreateProductDto) {
    await this.ensureCategory(dto.categoryId);
    const product = await this.products.save(this.products.create({ ...dto, name: dto.name.trim() }));
    return this.get(product.id);
  }

  async update(id: number, dto: UpdateProductDto) {
    if (dto.categoryId !== undefined) await this.ensureCategory(dto.categoryId);
    const changes = { ...dto };
    if (changes.name !== undefined) changes.name = changes.name.trim();
    if (Object.values(changes).some((value) => value !== undefined)) {
      const result = await this.products.update(id, changes);
      if (!result.affected) throw new NotFoundException('Товар не найден');
    }
    return this.get(id);
  }

  async remove(id: number) {
    if (!(await this.products.delete(id)).affected) throw new NotFoundException('Товар не найден');
  }
}

@ApiTags('products')
@Controller('products')
class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @ApiOperation({ summary: 'Получить товары и их категории', description: 'Фильтры по категории и цене действуют совместно. Сортировка по цене и id.' })
  list(@Query() query: ProductQueryDto) { return this.products.list(query); }

  @Get(':id')
  @ApiOperation({ summary: 'Получить товар' })
  get(@Param('id', ParseIntPipe) id: number) { return this.products.get(id); }

  @Post()
  @ApiOperation({ summary: 'Создать товар в существующей категории' })
  create(@Body() dto: CreateProductDto) { return this.products.create(dto); }

  @Patch(':id')
  @ApiOperation({ summary: 'Изменить товар' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProductDto) {
    return this.products.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Удалить товар' })
  remove(@Param('id', ParseIntPipe) id: number) { return this.products.remove(id); }
}

@Module({
  imports: [TypeOrmModule.forFeature([Product, Category])],
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
