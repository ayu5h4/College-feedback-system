const express = require('express');
const Feedback = require('../models/Feedback');
const User = require('../models/User');
const { adminAuth } = require('../middleware/auth');
const TeacherFeedback = require('../models/TeacherFeedback');
const multer = require('multer');
const XLSX = require('xlsx');
const bcrypt = require('bcryptjs');

const router = express.Router();

// Update a student's attendance percentage (admin only)
router.put('/users/:id/attendance', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { attendancePercentage } = req.body;

    if (attendancePercentage == null || isNaN(attendancePercentage)) {
      return res.status(400).json({ message: 'attendancePercentage must be a number' });
    }
    const numeric = Number(attendancePercentage);
    if (numeric < 0 || numeric > 100) {
      return res.status(400).json({ message: 'attendancePercentage must be between 0 and 100' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (user.role !== 'student') {
      return res.status(400).json({ message: 'Only students have attendance to update' });
    }

    user.attendancePercentage = numeric;
    await user.save();

    res.json({
      message: 'Attendance updated',
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
        attendancePercentage: user.attendancePercentage
      }
    });
  } catch (error) {
    console.error('Update attendance error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get dashboard KPIs
router.get('/dashboard/kpis', adminAuth, async (req, res) => {
  try {
    const totalFeedbacks = await Feedback.countDocuments();
    
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentFeedbacks = await Feedback.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });

    const sentimentStats = await Feedback.aggregate([
      {
        $group: {
          _id: '$sentiment.label',
          count: { $sum: 1 }
        }
      }
    ]);

    const positiveCount = sentimentStats.find(s => s._id === 'positive')?.count || 0;
    const overallSentiment = totalFeedbacks > 0 ? Math.round((positiveCount / totalFeedbacks) * 100) : 0;

    const categoryStats = await Feedback.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const mostCommonCategory = categoryStats[0]?.count > 0 ? categoryStats[0]._id : 'N/A';

    const negativeCategoryStats = await Feedback.aggregate([
      { $match: { 'sentiment.label': 'negative' } },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const categoryNeedingAttention = negativeCategoryStats[0]?.count > 0 ? negativeCategoryStats[0]._id : 'N/A';

    res.json({
      totalFeedbacks,
      recentFeedbacks,
      overallSentiment,
      mostCommonCategory,
      categoryNeedingAttention
    });
  } catch (error) {
    console.error('KPI calculation error:', error);
    res.status(500).json({ message: 'Server error calculating KPIs' });
  }
});

// Get sentiment breakdown
router.get('/dashboard/sentiment-breakdown', adminAuth, async (req, res) => {
  try {
    const sentimentBreakdown = await Feedback.aggregate([
      {
        $group: {
          _id: '$sentiment.label',
          count: { $sum: 1 }
        }
      }
    ]);

    const total = await Feedback.countDocuments();
    
    const breakdown = sentimentBreakdown.map(item => ({
      label: item._id,
      count: item.count,
      percentage: total > 0 ? Math.round((item.count / total) * 100) : 0
    }));

    res.json({ breakdown, total });
  } catch (error) {
    console.error('Sentiment breakdown error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get sentiment by category
router.get('/dashboard/sentiment-by-category', adminAuth, async (req, res) => {
  try {
    const sentimentByCategory = await Feedback.aggregate([
      {
        $group: {
          _id: {
            type: '$type',
            sentiment: '$sentiment.label'
          },
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: '$_id.type',
          sentiments: {
            $push: {
              sentiment: '$_id.sentiment',
              count: '$count'
            }
          }
        }
      }
    ]);

    res.json({ sentimentByCategory });
  } catch (error) {
    console.error('Sentiment by category error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get submission trends
router.get('/dashboard/submission-trends', adminAuth, async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const trends = await Feedback.aggregate([
      {
        $match: {
          createdAt: { $gte: thirtyDaysAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
      }
    ]);

    res.json({ trends });
  } catch (error) {
    console.error('Submission trends error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get word cloud data from negative feedback
router.get('/dashboard/word-cloud', adminAuth, async (req, res) => {
  try {
    const negativeFeedbacks = await Feedback.find(
      { 'sentiment.label': 'negative' },
      { feedback: 1 }
    );

    // Simple word frequency analysis
    const wordFreq = {};
    const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'can', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them']);

    negativeFeedbacks.forEach(feedback => {
      const words = feedback.feedback.toLowerCase()
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter(word => word.length > 2 && !stopWords.has(word));

      words.forEach(word => {
        wordFreq[word] = (wordFreq[word] || 0) + 1;
      });
    });

    const wordCloud = Object.entries(wordFreq)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 50)
      .map(([word, frequency]) => ({ word, frequency }));

    res.json({ wordCloud });
  } catch (error) {
    console.error('Word cloud error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get attendance correlation data
router.get('/dashboard/attendance-correlation', adminAuth, async (req, res) => {
  try {
    const correlationData = await Feedback.aggregate([
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user'
        }
      },
      {
        $unwind: '$user'
      },
      {
        $match: {
          'user.role': 'student'
        }
      },
      {
        $project: {
          attendancePercentage: '$user.attendancePercentage',
          sentimentScore: '$sentiment.score',
          username: '$user.username'
        }
      }
    ]);

    res.json({ correlationData });
  } catch (error) {
    console.error('Attendance correlation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// Import users (CSV/XLSX)
router.post('/users/import', adminAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'File is required' });
    const lower = (req.file.originalname || '').toLowerCase();
    const wb = XLSX.read(req.file.buffer, { type: 'buffer' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
    if (!Array.isArray(rows) || rows.length === 0) return res.status(400).json({ message: 'No rows found' });

    const errors = [];
    const toCreate = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const map = Object.keys(row).reduce((a, k) => { a[String(k).trim().toLowerCase()] = row[k]; return a; }, {});
      const username = String(map.username || '').trim();
      const password = String(map.password || '').trim();
      const role = String(map.role || '').trim().toLowerCase();
      const attendanceRaw = map.attendancepercentage ?? map.attendance;
      const attendancePercentage = attendanceRaw != null && String(attendanceRaw).toString().trim() !== '' ? Number(attendanceRaw) : undefined;
      if (!username || !password || !['student', 'teacher', 'admin'].includes(role)) { errors.push({ row: i + 2, message: 'Invalid row' }); continue; }
      if (role === 'student' && attendancePercentage != null && (isNaN(attendancePercentage) || attendancePercentage < 0 || attendancePercentage > 100)) { errors.push({ row: i + 2, message: 'Invalid attendance' }); continue; }
      if (await User.findOne({ username })) { errors.push({ row: i + 2, message: 'Username exists' }); continue; }
      const hash = await bcrypt.hash(password, 10);
      const doc = { username, password: hash, role };
      if (role === 'student' && attendancePercentage != null) doc.attendancePercentage = attendancePercentage;
      toCreate.push(doc);
    }
    const created = await User.insertMany(toCreate);
    res.json({ message: 'Import complete', created: created.length, errors });
  } catch (e) {
    console.error('Import users error:', e);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all feedback with filtering and pagination
router.get('/feedback', adminAuth, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      type,
      sentiment,
      username,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const filter = {};
    
    if (type && type !== 'all') {
      filter.type = type;
    }
    
    if (sentiment && sentiment !== 'all') {
      filter['sentiment.label'] = sentiment;
    }
    
    if (username) {
      filter.username = { $regex: username, $options: 'i' };
    }

    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const feedbacks = await Feedback.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .select('-userId');

    const total = await Feedback.countDocuments(filter);

    res.json({
      feedbacks,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        totalItems: total,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get feedback error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all users (for admin)
router.get('/users', adminAuth, async (req, res) => {
  try {
    const users = await User.find({}, 'username role attendancePercentage createdAt')
      .sort({ createdAt: -1 });

    res.json({ users });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all teacher feedbacks
router.get('/teacher-feedbacks', adminAuth, async (req, res) => {
  try {
    const feedbacks = await TeacherFeedback.find()
      .populate('studentId', 'username')
      .populate('teacherId', 'username')
      .populate('submittedByTeacherId', 'username')
      .sort({ createdAt: -1 });
    res.json({ feedbacks });
  } catch (error) {
    console.error('Get teacher feedbacks error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get teacher feedback statistics by teacher
router.get('/teacher-feedback-stats', adminAuth, async (req, res) => {
  try {
    const stats = await TeacherFeedback.aggregate([
      {
        $group: {
          _id: '$teacherId',
          teacherName: { $first: '$teacherName' },
          totalFeedbacks: { $sum: 1 },
          averageScore: { $avg: '$averageScore' },
          syllabusCoverage: { $avg: '$answers.syllabusCoverage' },
          beyondSyllabus: { $avg: '$answers.beyondSyllabus' },
          interactiveSessions: { $avg: '$answers.interactiveSessions' },
          moocsUsage: { $avg: '$answers.moocsUsage' },
          mentorship: { $avg: '$answers.mentorship' },
          practicalTraining: { $avg: '$answers.practicalTraining' },
          creativityEncouragement: { $avg: '$answers.creativityEncouragement' },
          beyondClassroom: { $avg: '$answers.beyondClassroom' },
          counseling: { $avg: '$answers.counseling' },
          fairEvaluation: { $avg: '$answers.fairEvaluation' }
        }
      },
      { $sort: { averageScore: -1 } }
    ]);
    res.json({ stats });
  } catch (error) {
    console.error('Get teacher feedback stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
