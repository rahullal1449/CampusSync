import express from 'express';
import {
  markAttendance,
  getAttendanceSheet,
  updateAttendanceRecord,
  getAttendanceHistory,
  getStudentAttendance,
  getSubjectAttendance,
  getTeacherDashboardStats,
  getAttendanceReports
} from '../controllers/attendanceController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getAttendanceHistory);
router.get('/dashboard', protect, authorize('teacher'), getTeacherDashboardStats);
router.get('/reports', protect, authorize('teacher'), getAttendanceReports);
router.get('/sheet', protect, getAttendanceSheet);
router.get('/student/:id', protect, getStudentAttendance);
router.get('/subject/:id', protect, authorize('teacher'), getSubjectAttendance);
router.post('/mark', protect, authorize('teacher'), markAttendance);
router.put('/:id', protect, authorize('teacher'), updateAttendanceRecord);

export default router;
