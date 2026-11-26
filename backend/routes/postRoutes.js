import { Router } from 'express';
import {
  createPost,
  deletePost,
  getPostById,
  getPosts,
  getStats,
  updatePost,
} from '../controllers/postController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(protect);

router.get('/stats', getStats);
router.route('/')
  .get(getPosts)
  .post(uploadImage.single('image'), createPost);

router.route('/:id')
  .get(getPostById)
  .put(uploadImage.single('image'), updatePost)
  .delete(deletePost);

export default router;
