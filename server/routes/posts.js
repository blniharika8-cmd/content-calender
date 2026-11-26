import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import mongoose from 'mongoose';
import Post from '../models/Post.js';
import { CHANNELS, STATUSES } from '../constants.js';

const router = Router();

function validateRequest(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return res.status(400).json({
      message: 'Please correct the invalid fields.',
      errors: result.array().map(({ path, msg }) => ({ field: path, message: msg })),
    });
  }
  return next();
}

const detailsValidators = [
  body('title').isString().withMessage('Title is required.').bail().trim().notEmpty().withMessage('Title is required.').bail().isLength({ max: 120 }).withMessage('Title must be 120 characters or fewer.'),
  body('caption').optional().isString().withMessage('Caption must be text.').bail().isLength({ max: 2000 }).withMessage('Caption must be 2000 characters or fewer.'),
  body('channel').isIn(CHANNELS).withMessage('Choose a valid channel.'),
  body('plannedDate').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Planned date must use YYYY-MM-DD format.').bail().custom((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }).withMessage('Planned date must be a real calendar date.'),
  body('assignee').optional().isString().withMessage('Assignee must be text.').bail().isLength({ max: 60 }).withMessage('Assignee must be 60 characters or fewer.'),
  body('allowOverlap').optional().isBoolean().withMessage('allowOverlap must be true or false.'),
];

const idValidator = param('id').custom((value) => mongoose.isValidObjectId(value)).withMessage('Post ID is invalid.');

async function findConflicts(channel, plannedDate, excludeId) {
  const query = { channel, plannedDate, status: { $ne: 'published' } };
  if (excludeId) query._id = { $ne: excludeId };
  return Post.find(query).sort({ createdAt: 1 });
}

function conflictResponse(res, conflicts) {
  return res.status(409).json({
    message: 'Another planned post already uses this channel and date.',
    conflicts,
  });
}

router.get('/', async (req, res, next) => {
  try {
    const posts = await Post.find().sort({ plannedDate: 1, createdAt: 1 });
    res.json(posts);
  } catch (error) {
    next(error);
  }
});

router.get('/conflicts', async (req, res, next) => {
  try {
    const posts = await Post.find({ status: { $ne: 'published' } }).sort({ plannedDate: 1 });
    const groups = new Map();
    for (const post of posts) {
      const key = `${post.channel}:${post.plannedDate}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(post);
    }
    const conflicts = [...groups.entries()]
      .filter(([, group]) => group.length > 1)
      .map(([key, group]) => {
        const [channel, plannedDate] = key.split(':');
        return { channel, plannedDate, posts: group };
      });
    res.json({ conflicts });
  } catch (error) {
    next(error);
  }
});

router.post('/', detailsValidators, validateRequest, async (req, res, next) => {
  try {
    const conflicts = await findConflicts(req.body.channel, req.body.plannedDate);
    if (conflicts.length && req.body.allowOverlap !== true) return conflictResponse(res, conflicts);

    const post = await Post.create({
      title: req.body.title,
      caption: req.body.caption ?? '',
      channel: req.body.channel,
      plannedDate: req.body.plannedDate,
      assignee: req.body.assignee ?? '',
      status: 'draft',
    });
    return res.status(201).json(post);
  } catch (error) {
    return next(error);
  }
});

router.put('/:id', idValidator, detailsValidators, validateRequest, async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.', errors: [] });

    if (post.status !== 'published') {
      const conflicts = await findConflicts(req.body.channel, req.body.plannedDate, post._id);
      if (conflicts.length && req.body.allowOverlap !== true) return conflictResponse(res, conflicts);
    }

    post.title = req.body.title;
    post.caption = req.body.caption ?? '';
    post.channel = req.body.channel;
    post.plannedDate = req.body.plannedDate;
    post.assignee = req.body.assignee ?? '';
    await post.save();
    return res.json(post);
  } catch (error) {
    return next(error);
  }
});

router.patch(
  '/:id/status',
  idValidator,
  body('status').isIn(STATUSES).withMessage('Choose a valid status.'),
  body('allowOverlap').optional().isBoolean().withMessage('allowOverlap must be true or false.'),
  validateRequest,
  async (req, res, next) => {
    try {
      const post = await Post.findById(req.params.id);
      if (!post) return res.status(404).json({ message: 'Post not found.', errors: [] });

      const oldIndex = STATUSES.indexOf(post.status);
      const newIndex = STATUSES.indexOf(req.body.status);
      if (Math.abs(newIndex - oldIndex) !== 1) {
        return res.status(400).json({
          message: 'A post can move only one step forward or backward.',
          errors: [{ field: 'status', message: 'Choose the adjacent status.' }],
        });
      }

      if (post.status === 'published' && req.body.status !== 'published') {
        const conflicts = await findConflicts(post.channel, post.plannedDate, post._id);
        if (conflicts.length && req.body.allowOverlap !== true) return conflictResponse(res, conflicts);
      }

      post.status = req.body.status;
      await post.save();
      return res.json(post);
    } catch (error) {
      return next(error);
    }
  }
);

router.delete('/:id', idValidator, validateRequest, async (req, res, next) => {
  try {
    const post = await Post.findByIdAndDelete(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.', errors: [] });
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

export default router;
