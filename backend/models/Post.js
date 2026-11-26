import mongoose from 'mongoose';

export const PLATFORMS = ['Instagram', 'Facebook', 'LinkedIn', 'X (Twitter)', 'YouTube'];
export const STATUSES = ['Draft', 'Pending', 'Scheduled', 'Published'];

const postSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Post title is required'],
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Post description is required'],
      trim: true,
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    platform: {
      type: String,
      required: [true, 'Social media platform is required'],
      enum: {
        values: PLATFORMS,
        message: `Platform must be one of: ${PLATFORMS.join(', ')}`,
      },
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: STATUSES,
        message: `Status must be one of: ${STATUSES.join(', ')}`,
      },
      default: 'Draft',
    },
    scheduledAt: {
      type: Date,
      required: [true, 'Publishing date and time is required'],
    },
    hashtags: {
      type: [String],
      default: [],
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

postSchema.index({ user: 1, scheduledAt: 1 });
postSchema.index({ user: 1, status: 1 });

export default mongoose.model('Post', postSchema);
