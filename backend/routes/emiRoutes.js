import express from 'express';
import { getEMIs, createEMI, updateEMI, deleteEMI } from '../controllers/emiController.js';
import protect from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // protect all EMI routes

router.get('/', getEMIs);
router.post('/', createEMI);
router.put('/:id', updateEMI);
router.delete('/:id', deleteEMI);

export default router;
