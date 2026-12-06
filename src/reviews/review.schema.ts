import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export const topics = ['catalog', 'delivery', 'support'] as const;
export type Topic = (typeof topics)[number];

@Schema({ collection: 'reviews', timestamps: true, versionKey: false })
export class Review {
  @Prop({ type: String, enum: topics, required: true })
  topic!: Topic;

  @Prop({ type: Number, min: 1, max: 5, required: true })
  rating!: number;

  @Prop({ type: String, required: true, trim: true, maxlength: 1000 })
  comment!: string;

  @Prop({ type: [String], default: [] })
  tags!: string[];
}

export type ReviewDocument = HydratedDocument<Review>;
export const ReviewSchema = SchemaFactory.createForClass(Review);
ReviewSchema.index({ topic: 1, rating: 1 });
