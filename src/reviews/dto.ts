import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { Topic, topics } from './review.schema';

export class CreateReviewDto {
  @ApiProperty({ enum: topics, example: 'delivery' })
  @IsIn(topics)
  topic!: Topic;

  @ApiProperty({ example: 5, minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @ApiProperty({ example: 'Заказ доставили вовремя' })
  @IsString()
  @Matches(/\S/)
  @MaxLength(1000)
  comment!: string;

  @ApiPropertyOptional({ type: [String], example: ['самовывоз', 'упаковка'] })
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @Matches(/\S/, { each: true })
  @MaxLength(50, { each: true })
  tags?: string[];
}

export class UpdateReviewDto extends PartialType(CreateReviewDto, { skipNullProperties: false }) {}

export class StatsQueryDto {
  @ApiPropertyOptional({ example: 3 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  minRating?: number;
}
