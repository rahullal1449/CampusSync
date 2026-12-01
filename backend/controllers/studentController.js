import Student from '../models/Student.js';
import { isValidEmail } from '../utils/validators.js';

// @desc    Get all students (with search filter)
// @route   GET /api/students
// @access  Private (Teacher / Student)
export const getStudents = async (req, res, next) => {
  try {
    const { search, className, section } = req.query;
    let query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { rollNumber: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    if (className) query.className = className;
    if (section) query.section = section;

    const students = await Student.find(query).sort({ rollNumber: 1 });
    res.json(students);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single student by ID
// @route   GET /api/students/:id
// @access  Private
export const getStudentById = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      res.status(404);
      throw new Error('Student not found');
    }
    res.json(student);
  } catch (error) {
    next(error);
  }
};

// @desc    Create new student
// @route   POST /api/students
// @access  Private (Teacher only)
export const createStudent = async (req, res, next) => {
  try {
    const { name, rollNumber, email, phone, className, section, semester } = req.body;

    if (!name || !rollNumber || !email || !className || !section || !semester) {
      res.status(400);
      throw new Error('Please fill all required fields');
    }

    if (!isValidEmail(email)) {
      res.status(400);
      throw new Error('Please provide a valid student email address');
    }

    const semNum = Number(semester);
    if (Number.isNaN(semNum) || semNum < 1 || semNum > 8) {
      res.status(400);
      throw new Error('Semester must be between 1 and 8');
    }

    const rollExists = await Student.findOne({ rollNumber });
    if (rollExists) {
      res.status(400);
      throw new Error('Student with this roll number already exists');
    }

    const emailExists = await Student.findOne({ email });
    if (emailExists) {
      res.status(400);
      throw new Error('Student with this email already exists');
    }

    const student = await Student.create({
      name,
      rollNumber,
      email,
      phone,
      className,
      section,
      semester
    });

    res.status(201).json(student);
  } catch (error) {
    next(error);
  }
};

// @desc    Update student details
// @route   PUT /api/students/:id
// @access  Private (Teacher only)
export const updateStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      res.status(404);
      throw new Error('Student not found');
    }

    const { name, rollNumber, email, phone, className, section, semester } = req.body;

    student.name = name || student.name;
    student.rollNumber = rollNumber || student.rollNumber;
    student.email = email || student.email;
    student.phone = phone !== undefined ? phone : student.phone;
    student.className = className || student.className;
    student.section = section || student.section;
    student.semester = semester || student.semester;

    const updatedStudent = await student.save();
    res.json(updatedStudent);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a student
// @route   DELETE /api/students/:id
// @access  Private (Teacher only)
export const deleteStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      res.status(404);
      throw new Error('Student not found');
    }

    await student.deleteOne();
    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    next(error);
  }
};
