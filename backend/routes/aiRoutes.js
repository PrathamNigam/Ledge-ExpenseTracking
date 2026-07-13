import express from 'express';
import { categorizeExpense, getInsights, chatWithAI } from '../controllers/aiController.js';
import protect from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // protect all AI routes

router.post('/categorize', categorizeExpense);
router.get('/insights', getInsights);
router.post('/chat', chatWithAI);

export default router;
