import {
  BadRequestException, Body, Controller, Delete, Get, HttpCode, Injectable, Module,
  NotFoundException, Param, Patch, Post, Query,
} from '@nestjs/common';
import { InjectModel, MongooseModule } from '@nestjs/mongoose';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Model, isObjectIdOrHexString } from 'mongoose';
import { CreateReviewDto, StatsQueryDto, UpdateReviewDto } from './dto';
import { Review, ReviewSchema, Topic } from './review.schema';

type ReviewStats = { topic: Topic; count: number; averageRating: number };

@Injectable()
class ReviewsService {
  constructor(@InjectModel(Review.name) private readonly reviews: Model<Review>) {}

  list() { return this.reviews.find().sort({ createdAt: -1, _id: -1 }).lean().exec(); }

  stats(query: StatsQueryDto) {
    return this.reviews.aggregate<ReviewStats>([
      { $match: { rating: { $gte: query.minRating ?? 1 } } },
      { $group: { _id: '$topic', count: { $sum: 1 }, averageRating: { $avg: '$rating' } } },
      { $project: { _id: 0, topic: '$_id', count: 1, averageRating: { $round: ['$averageRating', 2] } } },
      { $sort: { count: -1, topic: 1 } },
    ]).exec();
  }

  private requireId(id: string) {
    if (!isObjectIdOrHexString(id)) throw new BadRequestException('Некорректный ObjectId');
  }

  async get(id: string) {
    this.requireId(id);
    const review = await this.reviews.findById(id).lean().exec();
    if (!review) throw new NotFoundException('Отзыв не найден');
    return review;
  }

  create(dto: CreateReviewDto) { return this.reviews.create(dto); }

  async update(id: string, dto: UpdateReviewDto) {
    this.requireId(id);
    if (!Object.values(dto).some((value) => value !== undefined)) return this.get(id);
    const review = await this.reviews.findByIdAndUpdate(
      id, { $set: dto }, { new: true, runValidators: true },
    ).lean().exec();
    if (!review) throw new NotFoundException('Отзыв не найден');
    return review;
  }

  async remove(id: string) {
    this.requireId(id);
    if (!await this.reviews.findByIdAndDelete(id)) throw new NotFoundException('Отзыв не найден');
  }
}

@ApiTags('reviews')
@Controller('reviews')
class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get()
  @ApiOperation({ summary: 'Получить отзывы' })
  list() { return this.reviews.list(); }

  @Get('stats')
  @ApiOperation({ summary: 'Получить количество и среднюю оценку по темам' })
  stats(@Query() query: StatsQueryDto) { return this.reviews.stats(query); }

  @Get(':id')
  @ApiOperation({ summary: 'Получить отзыв по ObjectId' })
  get(@Param('id') id: string) { return this.reviews.get(id); }

  @Post()
  @ApiOperation({ summary: 'Создать отзыв' })
  create(@Body() dto: CreateReviewDto) { return this.reviews.create(dto); }

  @Patch(':id')
  @ApiOperation({ summary: 'Частично обновить отзыв' })
  update(@Param('id') id: string, @Body() dto: UpdateReviewDto) { return this.reviews.update(id, dto); }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Удалить отзыв' })
  remove(@Param('id') id: string) { return this.reviews.remove(id); }
}

@Module({
  imports: [MongooseModule.forFeature([{ name: Review.name, schema: ReviewSchema }])],
  controllers: [ReviewsController],
  providers: [ReviewsService],
})
export class ReviewsModule {}
