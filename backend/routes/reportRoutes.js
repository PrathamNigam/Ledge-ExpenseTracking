import express from 'express';
import { getSummary, exportData } from '../controllers/reportController.js';
import protect from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // protect all report routes

router.get('/summary', getSummary);
router.get('/export', exportData);

export default router;
