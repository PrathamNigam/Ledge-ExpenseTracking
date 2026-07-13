import express from 'express';
import { getCategories, createCategory, deleteCategory } from '../controllers/categoryController.js';
import protect from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // protect all category routes

router.get('/', getCategories);
router.post('/', createCategory);
router.delete('/:id', deleteCategory);

export default router;
