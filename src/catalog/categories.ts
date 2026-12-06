import { Body, ConflictException, Controller, Get, Injectable, Module, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Category } from './entities';
import { CreateCategoryDto } from './dto';

@Injectable()
class CategoriesService {
  constructor(@InjectRepository(Category) private readonly categories: Repository<Category>) {}

  list() { return this.categories.find({ order: { id: 'ASC' } }); }

  async create(dto: CreateCategoryDto) {
    const category = this.categories.create({ name: dto.name.trim() });
    try {
      return await this.categories.save(category);
    } catch (error) {
      if (error instanceof QueryFailedError && error.driverError.code === '23505') {
        throw new ConflictException('Категория с таким названием уже есть');
      }
      throw error;
    }
  }
}

@ApiTags('categories')
@Controller('categories')
class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @ApiOperation({ summary: 'Получить категории' })
  list() { return this.categories.list(); }

  @Post()
  @ApiOperation({ summary: 'Создать категорию' })
  create(@Body() dto: CreateCategoryDto) { return this.categories.create(dto); }
}

@Module({
  imports: [TypeOrmModule.forFeature([Category])],
  controllers: [CategoriesController],
  providers: [CategoriesService],
})
export class CategoriesModule {}
