import Subject from '../models/Subject.js';

// @desc    Get all subjects
// @route   GET /api/subjects
// @access  Private
export const getSubjects = async (req, res, next) => {
  try {
    const { semester, section } = req.query;
    let query = {};

    if (semester) query.semester = semester;
    if (section) query.section = section;

    const subjects = await Subject.find(query)
      .populate('teacherId', 'name email')
      .sort({ createdAt: -1 });

    res.json(subjects);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single subject by ID
// @route   GET /api/subjects/:id
// @access  Private
export const getSubjectById = async (req, res, next) => {
  try {
    const subject = await Subject.findById(req.params.id).populate('teacherId', 'name email');
    if (!subject) {
      res.status(404);
      throw new Error('Subject not found');
    }
    res.json(subject);
  } catch (error) {
    next(error);
  }
};

// @desc    Create new subject
// @route   POST /api/subjects
// @access  Private (Teacher only)
export const createSubject = async (req, res, next) => {
  try {
    const { name, subjectCode, semester, section } = req.body;

    if (!name || !subjectCode || !semester || !section) {
      res.status(400);
      throw new Error('Please provide subject name, code, semester, and section');
    }

    const semNum = Number(semester);
    if (Number.isNaN(semNum) || semNum < 1 || semNum > 8) {
      res.status(400);
      throw new Error('Semester must be between 1 and 8');
    }

    const codeExists = await Subject.findOne({ subjectCode: subjectCode.toUpperCase() });
    if (codeExists) {
      res.status(400);
      throw new Error('Subject code already exists');
    }

    const subject = await Subject.create({
      name,
      subjectCode: subjectCode.toUpperCase(),
      semester,
      section,
      teacherId: req.user._id
    });

    const populatedSubject = await Subject.findById(subject._id).populate('teacherId', 'name email');
    res.status(201).json(populatedSubject);
  } catch (error) {
    next(error);
  }
};

// @desc    Update subject
// @route   PUT /api/subjects/:id
// @access  Private (Teacher only)
export const updateSubject = async (req, res, next) => {
  try {
    const subject = await Subject.findById(req.params.id);

    if (!subject) {
      res.status(404);
      throw new Error('Subject not found');
    }

    const { name, subjectCode, semester, section } = req.body;

    subject.name = name || subject.name;
    subject.subjectCode = subjectCode ? subjectCode.toUpperCase() : subject.subjectCode;
    subject.semester = semester || subject.semester;
    subject.section = section || subject.section;

    const updatedSubject = await subject.save();
    const populatedSubject = await Subject.findById(updatedSubject._id).populate('teacherId', 'name email');
    res.json(populatedSubject);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete subject
// @route   DELETE /api/subjects/:id
// @access  Private (Teacher only)
export const deleteSubject = async (req, res, next) => {
  try {
    const subject = await Subject.findById(req.params.id);

    if (!subject) {
      res.status(404);
      throw new Error('Subject not found');
    }

    await subject.deleteOne();
    res.json({ message: 'Subject deleted successfully' });
  } catch (error) {
    next(error);
  }
};
