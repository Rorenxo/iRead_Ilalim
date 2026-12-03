import express from 'express';
import { getClassmates, updateProgress } from '../controllers/student.controller.js';
import { protect } from '../utils/auth.middleware.js';

const router = express.Router();

router.use(protect('student'));
router.get('/classmates', getClassmates);
router.patch('/progress', updateProgress);

export default router;
