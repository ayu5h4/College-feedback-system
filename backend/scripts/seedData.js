const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('../models/User');
const Feedback = require('../models/Feedback');
const TeacherFeedback = require('../models/TeacherFeedback');

// Load environment variables
dotenv.config();

const seedData = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/feedbackDB');
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Feedback.deleteMany({});
    await TeacherFeedback.deleteMany({});
    console.log('Cleared existing data');

    // Hash passwords
    const adminPassword = await bcrypt.hash('admin123', 10);
    const student1Password = await bcrypt.hash('student123', 10);
    const student2Password = await bcrypt.hash('student456', 10);
    const student3Password = await bcrypt.hash('student789', 10);
    const teacher1Password = await bcrypt.hash('teacher123', 10);
    const teacher2Password = await bcrypt.hash('teacher456', 10);

    // Create users
    const users = await User.insertMany([
      {
        username: 'admin',
        password: adminPassword,
        role: 'admin'
      },
      {
        username: 'student_eligible',
        password: student1Password,
        role: 'student',
        attendancePercentage: 92
      },
      {
        username: 'student_ineligible',
        password: student2Password,
        role: 'student',
        attendancePercentage: 68
      },
      {
        username: 'another_student',
        password: student3Password,
        role: 'student',
        attendancePercentage: 85
      },
      { username: 'teacher1', password: teacher1Password, role: 'teacher' },
      { username: 'teacher2', password: teacher2Password, role: 'teacher' }
    ]);

    console.log('Created users:', users.length);

    // Create richer sample feedback for 30 days
    const categories = ['College', 'Faculty', 'Campus', 'Syllabus', 'Other'];
    const messages = {
      College: [
        'Great facilities and helpful administration.',
        'Overall experience is satisfactory with room for improvement.',
        'Orientation programs were very organized.'
      ],
      Faculty: [
        'Professors are knowledgeable and approachable.',
        'Some lectures feel rushed and lack depth.',
        'Office hours have been really helpful.'
      ],
      Campus: [
        'Beautiful campus but parking is limited.',
        'Cafeteria quality improved this term.',
        'Wi-Fi coverage needs improvements in some areas.'
      ],
      Syllabus: [
        'Course content is comprehensive and up to date.',
        'Some courses have outdated materials that should be refreshed.',
        'Assessments align well with learning objectives.'
      ],
      Other: [
        'Clubs and activities are engaging.',
        'Support staff is friendly and responsive.',
        'More internship guidance would be appreciated.'
      ]
    };

    function pick(arr) { return arr[Math.floor(Math.random() * arr.length)] }
    function randomSentiment() {
      const r = Math.random();
      if (r < 0.4) return { score: 2 + Math.floor(Math.random() * 4), label: 'positive' };
      if (r < 0.75) return { score: -1 * (1 + Math.floor(Math.random() * 3)), label: 'negative' };
      return { score: 0, label: 'neutral' };
    }

    const sampleFeedbacks = [];
    const students = users.filter(u => u.role === 'student');
    const now = Date.now();
    for (let d = 0; d < 30; d++) {
      const day = new Date(now - d * 24 * 60 * 60 * 1000);
      const submissionsToday = 2 + Math.floor(Math.random() * 5); // 2-6 per day
      for (let i = 0; i < submissionsToday; i++) {
        const student = pick(students);
        const type = pick(categories);
        const sentiment = randomSentiment();
        const createdAt = new Date(day.getTime() + Math.floor(Math.random() * (24 * 60 * 60 * 1000)));
        sampleFeedbacks.push({
          feedback: pick(messages[type]),
          type,
          sentiment,
          userId: student._id,
          username: student.username,
          createdAt
        });
      }
    }

    const feedbacks = await Feedback.insertMany(sampleFeedbacks);
    console.log('Created feedback:', feedbacks.length);

    // Sample teacher feedback (student to teacher)
    const teachers = users.filter(u => u.role === 'teacher');
    const eligibleStudents = users.filter(u => u.role === 'student' && u.attendancePercentage >= 75);
    function gen() { const r = Math.random(); if (r < 0.7) return 3 + Math.floor(Math.random() * 3); if (r < 0.9) return 4; return 2 + Math.floor(Math.random() * 2); }
    const tfDocs = [];
    for (let i = 0; i < 12; i++) {
      const student = eligibleStudents[Math.floor(Math.random() * eligibleStudents.length)];
      const teacher = teachers[Math.floor(Math.random() * teachers.length)];
      const answers = { syllabusCoverage: gen(), beyondSyllabus: gen(), interactiveSessions: gen(), moocsUsage: gen(), mentorship: gen(), practicalTraining: gen(), creativityEncouragement: gen(), beyondClassroom: gen(), counseling: gen(), fairEvaluation: gen() };
      const scores = Object.values(answers);
      const averageScore = Number((scores.reduce((s, v) => s + v, 0) / scores.length).toFixed(2));
      tfDocs.push({ studentId: student._id, studentName: student.username, teacherId: teacher._id, teacherName: teacher.username, answers, comments: 'Good teacher', averageScore, createdAt: new Date() });
    }
    await TeacherFeedback.insertMany(tfDocs);

    console.log('\n=== SEEDING COMPLETE ===');
    console.log('Sample users created:');
    console.log('Admin: username=admin, password=admin123');
    console.log('Student (eligible): username=student_eligible, password=student123, attendance=92%');
    console.log('Student (ineligible): username=student_ineligible, password=student456, attendance=68%');
    console.log('Student (eligible): username=another_student, password=student789, attendance=85%');
    console.log('Teacher: username=teacher1, password=teacher123');
    console.log('Teacher: username=teacher2, password=teacher456');
    console.log('\nSample general feedback created:', feedbacks.length, 'entries');

    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedData();


