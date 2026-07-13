import express from 'express';
import { 
  getSubscriptions, 
  createSubscription, 
  updateSubscription, 
  deleteSubscription 
} from '../controllers/subscriptionController.js';
import protect from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // protect all subscription routes

router.get('/', getSubscriptions);
router.post('/', createSubscription);
router.put('/:id', updateSubscription);
router.delete('/:id', deleteSubscription);

export default router;
