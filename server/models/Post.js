import mongoose from 'mongoose';
import { CHANNELS, STATUSES } from '../constants.js';

const postSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, maxlength: 120, trim: true },
    caption: { type: String, maxlength: 2000, default: '', trim: true },
    channel: { type: String, required: true, enum: CHANNELS },
    plannedDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    status: { type: String, enum: STATUSES, default: 'draft' },
    assignee: { type: String, maxlength: 60, default: '', trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('Post', postSchema);
