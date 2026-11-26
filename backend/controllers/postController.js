import fs from 'fs';
import path from 'path';
import Post, { PLATFORMS, STATUSES } from '../models/Post.js';
import { UPLOADS_DIR } from '../middleware/uploadMiddleware.js';

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeHashtags(raw) {
  if (!raw) return [];

  let items = [];
  if (Array.isArray(raw)) {
    items = raw;
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) items = parsed;
      } catch {
        items = trimmed.split(/[\s,]+/);
      }
    } else {
      items = trimmed.split(/[\s,]+/);
    }
  }

  const seen = new Set();
  const result = [];
  for (const item of items) {
    const clean = String(item).trim().replace(/^#+/, '').toLowerCase();
    if (!clean) continue;
    const tag = `#${clean}`;
    if (!seen.has(tag)) {
      seen.add(tag);
      result.push(tag);
    }
    if (result.length >= 20) break;
  }
  return result;
}

function removeLocalUpload(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith('/uploads/')) return;
  const filename = path.basename(imageUrl);
  const fullPath = path.join(UPLOADS_DIR, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
}

function cleanupUploadedFile(file) {
  if (file?.path && fs.existsSync(file.path)) {
    fs.unlink(file.path, () => {});
  }
}

function parseScheduledDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * GET /api/posts/stats
 * Returns real MongoDB counts, platform breakdown, upcoming scheduled posts, and recent activity.
 */
export async function getStats(req, res, next) {
  try {
    const userId = req.user._id;
    const now = new Date();

    const [statusCounts, platformCounts, upcoming, recentActivity] = await Promise.all([
      Post.aggregate([
        { $match: { user: userId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Post.aggregate([
        { $match: { user: userId } },
        { $group: { _id: '$platform', count: { $sum: 1 } } },
      ]),
      Post.find({
        user: userId,
        status: 'Scheduled',
        scheduledAt: { $gte: now },
      })
        .sort({ scheduledAt: 1 })
        .limit(5),
      Post.find({ user: userId })
        .sort({ updatedAt: -1 })
        .limit(8),
    ]);

    const counts = {
      total: 0,
      draft: 0,
      pending: 0,
      scheduled: 0,
      published: 0,
    };

    for (const row of statusCounts) {
      const key = String(row._id).toLowerCase();
      if (key in counts) {
        counts[key] = row.count;
      }
      counts.total += row.count;
    }

    const byPlatform = PLATFORMS.map((platform) => {
      const match = platformCounts.find((row) => row._id === platform);
      return {
        platform,
        count: match ? match.count : 0,
      };
    });

    res.json({
      counts,
      byPlatform,
      upcoming,
      recentActivity,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/posts
 * Query params: status, platform, search, startDate, endDate, sort
 */
export async function getPosts(req, res, next) {
  try {
    const { status, platform, search, startDate, endDate, sort } = req.query;
    const filter = { user: req.user._id };

    if (status && status !== 'All') {
      if (!STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Invalid status filter.' });
      }
      filter.status = status;
    }

    if (platform && platform !== 'All') {
      if (!PLATFORMS.includes(platform)) {
        return res.status(400).json({ message: 'Invalid platform filter.' });
      }
      filter.platform = platform;
    }

    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { hashtags: regex },
      ];
    }

    if (startDate || endDate) {
      filter.scheduledAt = {};
      if (startDate) {
        const start = parseScheduledDate(startDate);
        if (!start) return res.status(400).json({ message: 'Invalid startDate.' });
        filter.scheduledAt.$gte = start;
      }
      if (endDate) {
        const end = parseScheduledDate(endDate);
        if (!end) return res.status(400).json({ message: 'Invalid endDate.' });
        filter.scheduledAt.$lte = end;
      }
    }

    let sortOption = { scheduledAt: 1 };
    if (sort === 'newest') sortOption = { createdAt: -1 };
    if (sort === 'updated') sortOption = { updatedAt: -1 };
    if (sort === 'oldest') sortOption = { scheduledAt: -1 };

    const posts = await Post.find(filter).sort(sortOption);
    res.json({ posts });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/posts/:id
 */
export async function getPostById(req, res, next) {
  try {
    const post = await Post.findOne({ _id: req.params.id, user: req.user._id });
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }
    res.json({ post });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/posts
 */
export async function createPost(req, res, next) {
  try {
    const { title, description, platform, status, scheduledAt, hashtags, imageUrl } = req.body || {};

    if (!title || !String(title).trim()) {
      cleanupUploadedFile(req.file);
      return res.status(400).json({ message: 'Post title is required.' });
    }
    if (!description || !String(description).trim()) {
      cleanupUploadedFile(req.file);
      return res.status(400).json({ message: 'Post description is required.' });
    }
    if (!PLATFORMS.includes(platform)) {
      cleanupUploadedFile(req.file);
      return res.status(400).json({ message: 'Please select a valid social media platform.' });
    }
    const postStatus = status || 'Draft';
    if (!STATUSES.includes(postStatus)) {
      cleanupUploadedFile(req.file);
      return res.status(400).json({ message: 'Please select a valid post status.' });
    }
    const parsedDate = parseScheduledDate(scheduledAt);
    if (!parsedDate) {
      cleanupUploadedFile(req.file);
      return res.status(400).json({ message: 'Please provide a valid publishing date and time.' });
    }

    const finalImageUrl = req.file
      ? `/uploads/${req.file.filename}`
      : typeof imageUrl === 'string'
        ? imageUrl.trim()
        : '';

    const post = await Post.create({
      user: req.user._id,
      title: String(title).trim(),
      description: String(description).trim(),
      platform,
      status: postStatus,
      scheduledAt: parsedDate,
      hashtags: normalizeHashtags(hashtags),
      imageUrl: finalImageUrl,
    });

    res.status(201).json({ post });
  } catch (err) {
    cleanupUploadedFile(req.file);
    next(err);
  }
}

/**
 * PUT /api/posts/:id
 */
export async function updatePost(req, res, next) {
  try {
    const post = await Post.findOne({ _id: req.params.id, user: req.user._id });
    if (!post) {
      cleanupUploadedFile(req.file);
      return res.status(404).json({ message: 'Post not found.' });
    }

    const { title, description, platform, status, scheduledAt, hashtags, removeImage } = req.body || {};

    if (title !== undefined) {
      if (!String(title).trim()) {
        cleanupUploadedFile(req.file);
        return res.status(400).json({ message: 'Post title cannot be empty.' });
      }
      post.title = String(title).trim();
    }

    if (description !== undefined) {
      if (!String(description).trim()) {
        cleanupUploadedFile(req.file);
        return res.status(400).json({ message: 'Post description cannot be empty.' });
      }
      post.description = String(description).trim();
    }

    if (platform !== undefined) {
      if (!PLATFORMS.includes(platform)) {
        cleanupUploadedFile(req.file);
        return res.status(400).json({ message: 'Invalid social media platform.' });
      }
      post.platform = platform;
    }

    if (status !== undefined) {
      if (!STATUSES.includes(status)) {
        cleanupUploadedFile(req.file);
        return res.status(400).json({ message: 'Invalid post status.' });
      }
      post.status = status;
    }

    if (scheduledAt !== undefined) {
      const parsedDate = parseScheduledDate(scheduledAt);
      if (!parsedDate) {
        cleanupUploadedFile(req.file);
        return res.status(400).json({ message: 'Invalid publishing date and time.' });
      }
      post.scheduledAt = parsedDate;
    }

    if (hashtags !== undefined) {
      post.hashtags = normalizeHashtags(hashtags);
    }

    if (req.file) {
      removeLocalUpload(post.imageUrl);
      post.imageUrl = `/uploads/${req.file.filename}`;
    } else if (removeImage === true || removeImage === 'true') {
      removeLocalUpload(post.imageUrl);
      post.imageUrl = '';
    }

    await post.save();
    res.json({ post });
  } catch (err) {
    cleanupUploadedFile(req.file);
    next(err);
  }
}

/**
 * DELETE /api/posts/:id
 */
export async function deletePost(req, res, next) {
  try {
    const post = await Post.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }
    removeLocalUpload(post.imageUrl);
    res.json({ message: 'Post deleted successfully.', id: post._id });
  } catch (err) {
    next(err);
  }
}
