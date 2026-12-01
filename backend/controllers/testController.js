import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import Attendance from '../models/Attendance.js';

export const getHealthCheck = (req, res) => {
  res.json({
    status: 'success',
    message: 'Backend modular structure is functioning correctly!',
    timestamp: new Date().toISOString()
  });
};

// @desc    Get non-sensitive aggregate platform metrics for Landing Page
// @route   GET /api/public-stats
// @access  Public
export const getPublicStats = async (req, res, next) => {
  try {
    const [totalStudents, totalSubjects, totalRecords, presentRecords] = await Promise.all([
      Student.countDocuments(),
      Subject.countDocuments(),
      Attendance.countDocuments(),
      Attendance.countDocuments({ status: 'present' })
    ]);

    const overallPercentage =
      totalRecords > 0 ? Math.round((presentRecords / totalRecords) * 100) : 0;

    res.json({
      totalStudents,
      totalSubjects,
      totalRecords,
      overallPercentage
    });
  } catch (error) {
    next(error);
  }
};
