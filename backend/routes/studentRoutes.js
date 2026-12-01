import express from 'express';
import {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent
} from '../controllers/studentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(protect, getStudents)
  .post(protect, authorize('teacher'), createStudent);

router.route('/:id')
  .get(protect, getStudentById)
  .put(protect, authorize('teacher'), updateStudent)
  .delete(protect, authorize('teacher'), deleteStudent);

export default router;
