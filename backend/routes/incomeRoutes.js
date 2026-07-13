import express from 'express';
import { 
  getIncomes, 
  getIncomeById, 
  createIncome, 
  updateIncome, 
  deleteIncome 
} from '../controllers/incomeController.js';
import protect from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // protect all income routes

router.get('/', getIncomes);
router.get('/:id', getIncomeById);
router.post('/', createIncome);
router.put('/:id', updateIncome);
router.delete('/:id', deleteIncome);

export default router;
