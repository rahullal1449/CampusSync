import User from '../models/User.js';
import Student from '../models/Student.js';
import generateToken from '../utils/generateToken.js';
import { isValidEmail } from '../utils/validators.js';

// @desc    Register a new user (Teacher or Student)
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, role, rollNumber, className, section, semester, phone } = req.body;

    if (!name || !name.trim() || !email || !password) {
      res.status(400);
      throw new Error('Please provide name, email, and password');
    }

    if (!isValidEmail(email)) {
      res.status(400);
      throw new Error('Please enter a valid email address');
    }

    if (password.length < 6) {
      res.status(400);
      throw new Error('Password must be at least 6 characters long');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      res.status(400);
      throw new Error('User already exists with this email');
    }

    const userRole = role === 'teacher' ? 'teacher' : 'student';

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: userRole
    });

    // If registered as student, link existing teacher-created profile or create a new Student document
    if (userRole === 'student') {
      const existingStudent = await Student.findOne({ email: normalizedEmail });
      if (existingStudent) {
        existingStudent.userId = user._id;
        await existingStudent.save();
      } else {
        await Student.create({
          name: name.trim(),
          email: normalizedEmail,
          rollNumber: rollNumber || `ROLL-${Date.now().toString().slice(-4)}`,
          phone: phone || '',
          className: className || 'CS',
          section: section || 'A',
          semester: semester || 1,
          userId: user._id
        });
      }
    }

    if (user) {
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id, user.role)
      });
    } else {
      res.status(400);
      throw new Error('Invalid user data');
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      throw new Error('Please provide email and password');
    }

    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id, user.role)
      });
    } else {
      res.status(401);
      throw new Error('Invalid email or password');
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get user profile (with linked student academic profile if student)
// @route   GET /api/auth/profile
// @access  Private
export const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    let studentProfile = null;
    if (user.role === 'student') {
      studentProfile = await Student.findOne({
        $or: [{ userId: user._id }, { email: user.email }]
      });
    }

    res.json({
      ...user.toObject(),
      studentProfile
    });
  } catch (error) {
    next(error);
  }
};
