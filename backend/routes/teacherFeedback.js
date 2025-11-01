const express = require('express');
const { body, validationResult } = require('express-validator');
const TeacherFeedback = require('../models/TeacherFeedback');
const User = require('../models/User');
const { auth, studentAuth, teacherAuth } = require('../middleware/auth');

const router = express.Router();

// Submit teacher feedback (students). Supports 10 scores (optional) + comments (optional) but at least one required
router.post('/submit', studentAuth, [
  body('teacherId').isMongoId().withMessage('Valid teacherId required'),
  body('comments').optional().isString().isLength({ max: 2000 }),
  body('answers').optional().isObject()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { teacherId, answers = {}, comments = '' } = req.body;

    const teacher = await User.findById(teacherId);
    if (!teacher || teacher.role !== 'teacher') return res.status(400).json({ message: 'Selected user is not a teacher' });

    const numericScores = Object.values(answers || {}).filter(v => typeof v === 'number');
    if ((!comments || !comments.trim()) && numericScores.length === 0) {
      return res.status(400).json({ message: 'Provide comments or at least one score' });
    }
    const averageScore = numericScores.length > 0 ? Number((numericScores.reduce((s, v) => s + v, 0) / numericScores.length).toFixed(2)) : 0;

    const doc = new TeacherFeedback({
      studentId: req.user._id,
      studentName: req.user.username,
      teacherId,
      teacherName: teacher.username,
      answers,
      comments: comments.trim(),
      averageScore
    });
    await doc.save();
    res.status(201).json({ message: 'Teacher feedback submitted successfully', feedback: { id: doc._id } });
  } catch (e) {
    console.error('Student teacher feedback error:', e);
    res.status(500).json({ message: 'Server error' });
  }
});

// Submit teacher-to-teacher feedback (textarea only by requirement; we still accept optional numeric)
router.post('/submit-teacher-feedback', teacherAuth, [
  body('teacherId').isMongoId().withMessage('Valid teacherId required'),
  body('comments').optional().isString().isLength({ max: 2000 }),
  body('answers').optional().isObject()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { teacherId, answers = {}, comments = '' } = req.body;
    if (teacherId === String(req.user._id)) return res.status(400).json({ message: 'You cannot submit feedback about yourself' });

    const teacher = await User.findById(teacherId);
    if (!teacher || teacher.role !== 'teacher') return res.status(400).json({ message: 'Selected user is not a teacher' });

    const existing = await TeacherFeedback.findOne({ submittedByTeacher: true, submittedByTeacherId: req.user._id, teacherId });
    if (existing) return res.status(400).json({ message: 'You have already submitted feedback for this teacher' });

    const numericScores = Object.values(answers || {}).filter(v => typeof v === 'number');
    if ((!comments || !comments.trim()) && numericScores.length === 0) {
      return res.status(400).json({ message: 'Provide comments or at least one score' });
    }
    const averageScore = numericScores.length > 0 ? Number((numericScores.reduce((s, v) => s + v, 0) / numericScores.length).toFixed(2)) : 0;

    const doc = new TeacherFeedback({
      submittedByTeacher: true,
      submittedByTeacherId: req.user._id,
      submittedByTeacherName: req.user.username,
      teacherId,
      teacherName: teacher.username,
      answers,
      comments: comments.trim(),
      averageScore
    });
    await doc.save();
    res.status(201).json({ message: 'Teacher feedback submitted successfully', feedback: { id: doc._id } });
  } catch (e) {
    console.error('Teacher peer feedback error:', e);
    res.status(500).json({ message: 'Server error' });
  }
});

// List teachers for selection (open to authenticated via upstream route protection)
router.get('/teachers', auth, async (req, res) => {
  try {
    const filter = { role: 'teacher' };
    if (req.user?.role === 'teacher') {
      // Exclude the logged-in teacher from the list
      filter._id = { $ne: req.user._id };
    }
    const teachers = await User.find(filter).select('username _id').sort({ username: 1 });
    res.json({ teachers });
  } catch (e) {
    console.error('List teachers error:', e);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;


