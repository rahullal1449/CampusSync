import express from 'express';
import {
  getSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject
} from '../controllers/subjectController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(protect, getSubjects)
  .post(protect, authorize('teacher'), createSubject);

router.route('/:id')
  .get(protect, getSubjectById)
  .put(protect, authorize('teacher'), updateSubject)
  .delete(protect, authorize('teacher'), deleteSubject);

export default router;
