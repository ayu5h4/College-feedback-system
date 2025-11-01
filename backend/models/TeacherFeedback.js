const mongoose = require('mongoose');

const teacherFeedbackSchema = new mongoose.Schema({
  // Student-submitted feedback (optional if submitted by teacher)
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
  studentName: { type: String, required: false },

  // Teacher-submitted feedback flags and identity (peer evaluation)
  submittedByTeacher: { type: Boolean, default: false },
  submittedByTeacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
  submittedByTeacherName: { type: String, required: false },

  // Target teacher
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  teacherName: { type: String, required: true },

  // Answers (optional per question, 1-5)
  answers: {
    syllabusCoverage: { type: Number, min: 1, max: 5, required: false },
    beyondSyllabus: { type: Number, min: 1, max: 5, required: false },
    interactiveSessions: { type: Number, min: 1, max: 5, required: false },
    moocsUsage: { type: Number, min: 1, max: 5, required: false },
    mentorship: { type: Number, min: 1, max: 5, required: false },
    practicalTraining: { type: Number, min: 1, max: 5, required: false },
    creativityEncouragement: { type: Number, min: 1, max: 5, required: false },
    beyondClassroom: { type: Number, min: 1, max: 5, required: false },
    counseling: { type: Number, min: 1, max: 5, required: false },
    fairEvaluation: { type: Number, min: 1, max: 5, required: false }
  },

  // Optional comments
  comments: { type: String, trim: true, maxlength: 2000 },

  // Average score across provided answers (0 if none)
  averageScore: { type: Number, required: true, default: 0 }
}, { timestamps: true });

teacherFeedbackSchema.index({ teacherId: 1, createdAt: -1 });
teacherFeedbackSchema.index({ studentId: 1 });
teacherFeedbackSchema.index({ submittedByTeacherId: 1 });

module.exports = mongoose.model('TeacherFeedback', teacherFeedbackSchema);


