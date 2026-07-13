import express from 'express';
import { getBudgets, createOrUpdateBudget, deleteBudget } from '../controllers/budgetController.js';
import protect from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // protect all budget routes

router.get('/', getBudgets);
router.post('/', createOrUpdateBudget);
router.delete('/:id', deleteBudget);

export default router;
