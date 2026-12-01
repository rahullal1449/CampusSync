import mongoose from 'mongoose';
import Attendance from '../models/Attendance.js';
import Subject from '../models/Subject.js';
import Student from '../models/Student.js';
import { isValidDateYYYYMMDD } from '../utils/validators.js';

// Helper to compute attendance summary stats cleanly
const calculateSummary = (records) => {
  const totalClasses = records.length;
  const presentClasses = records.filter((r) => r.status === 'present').length;
  const absentClasses = totalClasses - presentClasses;
  const percentage =
    totalClasses > 0 ? Number(((presentClasses / totalClasses) * 100).toFixed(2)) : 0;

  return {
    totalClasses,
    presentClasses,
    absentClasses,
    percentage
  };
};

// Helper to group attendance records by subject and compute percentages
const calculateSubjectWise = (records) => {
  const subjectMap = new Map();

  for (const rec of records) {
    if (!rec.subjectId) continue;
    const subId = rec.subjectId._id ? rec.subjectId._id.toString() : rec.subjectId.toString();

    if (!subjectMap.has(subId)) {
      subjectMap.set(subId, {
        subjectId: subId,
        subjectName: rec.subjectId.name || 'Unknown Subject',
        subjectCode: rec.subjectId.subjectCode || '',
        semester: rec.subjectId.semester || null,
        section: rec.subjectId.section || '',
        totalClasses: 0,
        presentClasses: 0,
        absentClasses: 0,
        percentage: 0
      });
    }

    const entry = subjectMap.get(subId);
    entry.totalClasses += 1;
    if (rec.status === 'present') {
      entry.presentClasses += 1;
    } else {
      entry.absentClasses += 1;
    }
    entry.percentage = Number(((entry.presentClasses / entry.totalClasses) * 100).toFixed(2));
  }

  return Array.from(subjectMap.values());
};

// Helper to resolve the Student document for a logged-in student user
const resolveLoggedInStudent = async (user) => {
  return Student.findOne({
    $or: [{ userId: user._id }, { email: user.email }]
  });
};

// @desc    Mark or Bulk Update Attendance for a subject on a date
// @route   POST /api/attendance/mark
// @access  Private (Teacher only)
export const markAttendance = async (req, res, next) => {
  try {
    const { subjectId, date, attendanceData } = req.body;

    if (!subjectId || !date || !attendanceData || !Array.isArray(attendanceData)) {
      res.status(400);
      throw new Error('Please provide subjectId, date, and attendanceData array');
    }

    if (!mongoose.Types.ObjectId.isValid(subjectId)) {
      res.status(400);
      throw new Error('Invalid subjectId');
    }

    if (!isValidDateYYYYMMDD(date)) {
      res.status(400);
      throw new Error('Date must be a valid date in YYYY-MM-DD format');
    }

    // Verify Subject exists
    const subject = await Subject.findById(subjectId);
    if (!subject) {
      res.status(404);
      throw new Error('Subject not found');
    }

    // Verify referenced students exist in database
    const validIds = attendanceData
      .map((item) => item.studentId)
      .filter((id) => mongoose.Types.ObjectId.isValid(id));
    const existingStudents = await Student.find({ _id: { $in: validIds } }).select('_id');
    const existingStudentSet = new Set(existingStudents.map((s) => s._id.toString()));

    const results = [];

    // Process each student's attendance record via upsert (insert or update)
    for (const item of attendanceData) {
      const { studentId, status } = item;

      if (!studentId || !existingStudentSet.has(studentId.toString()) || !['present', 'absent'].includes(status)) {
        continue;
      }

      // Upsert to handle both new attendance and editing previous attendance seamlessly
      const record = await Attendance.findOneAndUpdate(
        { studentId, subjectId, date },
        {
          studentId,
          subjectId,
          date,
          status,
          markedBy: req.user._id
        },
        { upsert: true, new: true, runValidators: true }
      );

      results.push(record);
    }

    res.status(200).json({
      message: 'Attendance saved successfully',
      count: results.length,
      records: results
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get attendance sheet for a specific subject and date
// @route   GET /api/attendance/sheet
// @access  Private
export const getAttendanceSheet = async (req, res, next) => {
  try {
    const { subjectId, date } = req.query;

    if (!subjectId || !date) {
      res.status(400);
      throw new Error('Please provide subjectId and date');
    }

    if (!mongoose.Types.ObjectId.isValid(subjectId)) {
      res.status(400);
      throw new Error('Invalid subjectId');
    }

    if (!isValidDateYYYYMMDD(date)) {
      res.status(400);
      throw new Error('Date must be a valid date in YYYY-MM-DD format');
    }

    const subject = await Subject.findById(subjectId);
    if (!subject) {
      res.status(404);
      throw new Error('Subject not found');
    }

    // Fetch students matching the subject's semester and section
    const students = await Student.find({
      semester: subject.semester,
      section: subject.section
    }).sort({ rollNumber: 1 });

    // Fetch existing attendance records for this subject and date
    const existingRecords = await Attendance.find({
      subjectId,
      date
    });

    // Map existing records by studentId for O(1) lookup
    const attendanceMap = {};
    existingRecords.forEach((rec) => {
      attendanceMap[rec.studentId.toString()] = rec.status;
    });

    // Combine student details with attendance status
    const sheet = students.map((student) => ({
      _id: student._id,
      name: student.name,
      rollNumber: student.rollNumber,
      email: student.email,
      className: student.className,
      section: student.section,
      status: attendanceMap[student._id.toString()] || 'present' // Default to 'present' if unassigned
    }));

    res.json({
      subject,
      date,
      isAlreadyMarked: existingRecords.length > 0,
      students: sheet
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update single attendance record status
// @route   PUT /api/attendance/:id
// @access  Private (Teacher only)
export const updateAttendanceRecord = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['present', 'absent'].includes(status)) {
      res.status(400);
      throw new Error('Status must be present or absent');
    }

    const record = await Attendance.findById(req.params.id);
    if (!record) {
      res.status(404);
      throw new Error('Attendance record not found');
    }

    record.status = status;
    record.markedBy = req.user._id;
    await record.save();

    res.json({ message: 'Attendance updated successfully', record });
  } catch (error) {
    next(error);
  }
};

// @desc    Get filtered attendance history with summary & subject-wise percentages
// @route   GET /api/attendance
// @access  Private (Teachers see all/filtered; Students see only their own)
export const getAttendanceHistory = async (req, res, next) => {
  try {
    const { studentId, subjectId, date, startDate, endDate, status } = req.query;
    const query = {};

    // Students may only query their own attendance records
    if (req.user.role === 'student') {
      const studentProfile = await resolveLoggedInStudent(req.user);
      if (!studentProfile) {
        return res.json({
          records: [],
          summary: calculateSummary([]),
          subjectWise: []
        });
      }
      query.studentId = studentProfile._id;
    } else if (studentId) {
      if (!mongoose.Types.ObjectId.isValid(studentId)) {
        res.status(400);
        throw new Error('Invalid studentId filter');
      }
      query.studentId = studentId;
    }

    if (subjectId) {
      if (!mongoose.Types.ObjectId.isValid(subjectId)) {
        res.status(400);
        throw new Error('Invalid subjectId filter');
      }
      query.subjectId = subjectId;
    }

    if (status && ['present', 'absent'].includes(status)) {
      query.status = status;
    }

    // Exact date takes precedence; otherwise apply YYYY-MM-DD range
    if (date) {
      query.date = date;
    } else if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = startDate;
      if (endDate) query.date.$lte = endDate;
    }

    const records = await Attendance.find(query)
      .populate('studentId', 'name rollNumber className section semester')
      .populate('subjectId', 'name subjectCode semester section')
      .populate('markedBy', 'name email')
      .sort({ date: -1, createdAt: -1 });

    res.json({
      records,
      summary: calculateSummary(records),
      subjectWise: calculateSubjectWise(records)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get attendance history and percentage breakdown for a student
// @route   GET /api/attendance/student/:id
// @access  Private (Teacher or the Student themselves; supports :id = "me")
export const getStudentAttendance = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { subjectId, startDate, endDate } = req.query;

    let student;
    if (id === 'me') {
      student = await resolveLoggedInStudent(req.user);
    } else {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error('Invalid student ID');
      }
      student = await Student.findById(id);
    }

    if (!student) {
      res.status(404);
      throw new Error('Student profile not found');
    }

    // Enforce student data isolation: students can only read their own attendance
    if (req.user.role === 'student') {
      const ownStudent = await resolveLoggedInStudent(req.user);
      if (!ownStudent || ownStudent._id.toString() !== student._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to view another student attendance');
      }
    }

    const query = { studentId: student._id };
    if (subjectId && mongoose.Types.ObjectId.isValid(subjectId)) {
      query.subjectId = subjectId;
    }
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = startDate;
      if (endDate) query.date.$lte = endDate;
    }

    const records = await Attendance.find(query)
      .populate('subjectId', 'name subjectCode semester section')
      .populate('markedBy', 'name email')
      .sort({ date: -1, createdAt: -1 });

    res.json({
      student,
      summary: calculateSummary(records),
      subjectWise: calculateSubjectWise(records),
      records
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get attendance history and student-wise percentages for a subject
// @route   GET /api/attendance/subject/:id
// @access  Private (Teacher only)
export const getSubjectAttendance = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { date, startDate, endDate } = req.query;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      throw new Error('Invalid subject ID');
    }

    const subject = await Subject.findById(id).populate('teacherId', 'name email');
    if (!subject) {
      res.status(404);
      throw new Error('Subject not found');
    }

    const query = { subjectId: subject._id };
    if (date) {
      query.date = date;
    } else if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = startDate;
      if (endDate) query.date.$lte = endDate;
    }

    const records = await Attendance.find(query)
      .populate('studentId', 'name rollNumber className section semester')
      .populate('markedBy', 'name email')
      .sort({ date: -1, createdAt: -1 });

    // Build student-wise breakdown for this subject
    const studentMap = new Map();
    for (const rec of records) {
      if (!rec.studentId) continue;
      const stId = rec.studentId._id.toString();
      if (!studentMap.has(stId)) {
        studentMap.set(stId, {
          studentId: stId,
          name: rec.studentId.name,
          rollNumber: rec.studentId.rollNumber,
          totalClasses: 0,
          presentClasses: 0,
          absentClasses: 0,
          percentage: 0
        });
      }
      const entry = studentMap.get(stId);
      entry.totalClasses += 1;
      if (rec.status === 'present') {
        entry.presentClasses += 1;
      } else {
        entry.absentClasses += 1;
      }
      entry.percentage = Number(((entry.presentClasses / entry.totalClasses) * 100).toFixed(2));
    }

    const studentWise = Array.from(studentMap.values()).sort((a, b) =>
      a.rollNumber.localeCompare(b.rollNumber)
    );

    res.json({
      subject,
      summary: calculateSummary(records),
      studentWise,
      records
    });
  } catch (error) {
    next(error);
  }
};


// @desc    Get Teacher Dashboard statistics (overview, today stats, subject & student stats, recent logs)
// @route   GET /api/attendance/dashboard
// @access  Private (Teacher only)
export const getTeacherDashboardStats = async (req, res, next) => {
  try {
    const today = req.query.date || new Date().toISOString().split('T')[0];

    const [totalStudents, totalSubjects, allRecords] = await Promise.all([
      Student.countDocuments(),
      Subject.countDocuments(),
      Attendance.find({})
        .populate('studentId', 'name rollNumber className section semester')
        .populate('subjectId', 'name subjectCode semester section')
        .sort({ date: -1, createdAt: -1 })
    ]);

    const todayRecords = allRecords.filter((rec) => rec.date === today);
    const todayPresent = todayRecords.filter((rec) => rec.status === 'present').length;
    const todayAbsent = todayRecords.length - todayPresent;
    const todayPercentage =
      todayRecords.length > 0
        ? Number(((todayPresent / todayRecords.length) * 100).toFixed(2))
        : 0;

    const overall = calculateSummary(allRecords);
    const subjectStats = calculateSubjectWise(allRecords);

    // Build student statistics sorted by rollNumber
    const studentMap = new Map();
    for (const rec of allRecords) {
      if (!rec.studentId) continue;
      const stId = rec.studentId._id.toString();
      if (!studentMap.has(stId)) {
        studentMap.set(stId, {
          studentId: stId,
          rollNumber: rec.studentId.rollNumber,
          name: rec.studentId.name,
          className: rec.studentId.className,
          section: rec.studentId.section,
          totalClasses: 0,
          presentClasses: 0,
          absentClasses: 0,
          percentage: 0
        });
      }
      const entry = studentMap.get(stId);
      entry.totalClasses += 1;
      if (rec.status === 'present') {
        entry.presentClasses += 1;
      } else {
        entry.absentClasses += 1;
      }
      entry.percentage = Number(((entry.presentClasses / entry.totalClasses) * 100).toFixed(2));
    }

    const studentStats = Array.from(studentMap.values()).sort((a, b) => a.percentage - b.percentage);

    // Build recent 7-date trend for visual bar chart
    const dateMap = new Map();
    for (const rec of allRecords) {
      if (!dateMap.has(rec.date)) {
        dateMap.set(rec.date, { date: rec.date, present: 0, absent: 0, total: 0, percentage: 0 });
      }
      const d = dateMap.get(rec.date);
      d.total += 1;
      if (rec.status === 'present') d.present += 1;
      else d.absent += 1;
      d.percentage = Number(((d.present / d.total) * 100).toFixed(2));
    }

    const dailyTrend = Array.from(dateMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-7);

    res.json({
      date: today,
      overview: {
        totalStudents,
        totalSubjects,
        todayPresent,
        todayAbsent,
        todayTotal: todayRecords.length,
        todayPercentage,
        overallPercentage: overall.percentage,
        totalMarkedRecords: overall.totalClasses
      },
      recentAttendance: allRecords.slice(0, 8),
      subjectStats,
      studentStats,
      dailyTrend
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get comprehensive attendance reports (student-wise, subject-wise, class-wise, date-wise)
// @route   GET /api/attendance/reports
// @access  Private (Teacher only)
export const getAttendanceReports = async (req, res, next) => {
  try {
    const { studentId, subjectId, className, section, semester, startDate, endDate } = req.query;

    const attendanceQuery = {};

    // Filter matching students by className, section, semester, or explicit studentId
    if (studentId) {
      if (!mongoose.Types.ObjectId.isValid(studentId)) {
        res.status(400);
        throw new Error('Invalid studentId filter');
      }
      attendanceQuery.studentId = studentId;
    } else if (className || section || semester) {
      const studentFilter = {};
      if (className) studentFilter.className = className;
      if (section) studentFilter.section = section;
      if (semester) studentFilter.semester = Number(semester);

      const matchedStudents = await Student.find(studentFilter).select('_id');
      attendanceQuery.studentId = { $in: matchedStudents.map((s) => s._id) };
    }

    if (subjectId) {
      if (!mongoose.Types.ObjectId.isValid(subjectId)) {
        res.status(400);
        throw new Error('Invalid subjectId filter');
      }
      attendanceQuery.subjectId = subjectId;
    }

    if (startDate || endDate) {
      attendanceQuery.date = {};
      if (startDate) attendanceQuery.date.$gte = startDate;
      if (endDate) attendanceQuery.date.$lte = endDate;
    }

    const records = await Attendance.find(attendanceQuery)
      .populate('studentId', 'name rollNumber className section semester')
      .populate('subjectId', 'name subjectCode semester section')
      .sort({ date: -1, createdAt: -1 });

    const summary = calculateSummary(records);
    const subjectWise = calculateSubjectWise(records);

    // 1. Student-wise report
    const studentMap = new Map();
    // 2. Class-wise report
    const classMap = new Map();
    // 3. Date-wise report
    const dateMap = new Map();

    for (const rec of records) {
      const isPresent = rec.status === 'present';

      if (rec.studentId) {
        const stId = rec.studentId._id.toString();
        if (!studentMap.has(stId)) {
          studentMap.set(stId, {
            studentId: stId,
            rollNumber: rec.studentId.rollNumber,
            name: rec.studentId.name,
            className: rec.studentId.className,
            section: rec.studentId.section,
            semester: rec.studentId.semester,
            totalClasses: 0,
            presentClasses: 0,
            absentClasses: 0,
            percentage: 0
          });
        }
        const stEntry = studentMap.get(stId);
        stEntry.totalClasses += 1;
        if (isPresent) stEntry.presentClasses += 1;
        else stEntry.absentClasses += 1;
        stEntry.percentage = Number(((stEntry.presentClasses / stEntry.totalClasses) * 100).toFixed(2));

        const classKey = `${rec.studentId.className}|${rec.studentId.section}|${rec.studentId.semester}`;
        if (!classMap.has(classKey)) {
          classMap.set(classKey, {
            classKey,
            className: rec.studentId.className,
            section: rec.studentId.section,
            semester: rec.studentId.semester,
            totalClasses: 0,
            presentClasses: 0,
            absentClasses: 0,
            percentage: 0
          });
        }
        const clsEntry = classMap.get(classKey);
        clsEntry.totalClasses += 1;
        if (isPresent) clsEntry.presentClasses += 1;
        else clsEntry.absentClasses += 1;
        clsEntry.percentage = Number(((clsEntry.presentClasses / clsEntry.totalClasses) * 100).toFixed(2));
      }

      if (!dateMap.has(rec.date)) {
        dateMap.set(rec.date, {
          date: rec.date,
          totalClasses: 0,
          presentClasses: 0,
          absentClasses: 0,
          percentage: 0
        });
      }
      const dateEntry = dateMap.get(rec.date);
      dateEntry.totalClasses += 1;
      if (isPresent) dateEntry.presentClasses += 1;
      else dateEntry.absentClasses += 1;
      dateEntry.percentage = Number(((dateEntry.presentClasses / dateEntry.totalClasses) * 100).toFixed(2));
    }

    const studentWise = Array.from(studentMap.values()).sort((a, b) =>
      a.rollNumber.localeCompare(b.rollNumber)
    );
    const classWise = Array.from(classMap.values()).sort((a, b) =>
      a.classKey.localeCompare(b.classKey)
    );
    const dateWise = Array.from(dateMap.values()).sort((a, b) =>
      b.date.localeCompare(a.date)
    );

    res.json({
      summary,
      studentWise,
      subjectWise,
      classWise,
      dateWise
    });
  } catch (error) {
    next(error);
  }
};
