# College Feedback System

A comprehensive full-stack web application that serves as a feedback system for colleges, featuring role-based access for students, teachers, and administrators with advanced analytics and sentiment analysis.

## 🚀 Features

### For Students
- **User Registration & Authentication**: Secure Basic Auth (via API) with server-side verification
- **Attendance-Based Access Control**: Students need 75%+ attendance to submit feedback
- **Categorized Feedback Submission**: Submit feedback across 5 categories (College, Faculty, Campus, Syllabus, Other)
- **Teacher Feedback System**: Submit structured feedback about teachers with 10 specific questions (1-5 scale)
- **Feedback History**: View all previously submitted feedback with sentiment analysis
- **Real-time Eligibility Check**: Instant feedback on attendance requirements

### For Teachers
- **Teacher Dashboard**: Submit feedback about other teachers
- **Peer Evaluation**: Evaluate colleagues across 10 evaluation criteria
- **Structured Feedback Form**: Use the same 10 questions as students for consistency
- **Prevent Self-Evaluation**: Cannot submit feedback about yourself
- **Privacy**: Teachers cannot view feedback about themselves

### For Administrators
- **Advanced Analytics Dashboard**: Comprehensive KPIs and data visualizations
- **Sentiment Analysis**: AI-powered sentiment analysis of all feedback
- **Interactive Charts**: 
  - Sentiment distribution (Donut Chart)
  - Sentiment by category (Stacked Bar Chart)
  - Submission trends over time (Line Chart)
  - Attendance vs Sentiment correlation (Scatter Plot)
- **Word Cloud**: Visual representation of common issues from negative feedback
- **Teacher Feedback Analytics**: View detailed teacher performance statistics
- **Filterable Data Table**: Advanced filtering and pagination for feedback exploration
- **Real-time Data**: Refresh dashboard data on demand
- **Teacher Performance Reports**: Track teacher ratings across 10 evaluation criteria
- **User Import**: Import users (admins, teachers, students) via CSV/Excel

### General Features
- **Dark/Light Mode Toggle**: Persistent theme switching
- **Responsive Design**: Fully responsive across all devices
- **Minimalistic UI**: Clean, modern design with excellent UX
- **Role-based Routing**: Automatic redirection based on user roles
- **Protected Routes**: Secure access control for all pages

## 🛠️ Tech Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **bcryptjs** for password hashing
- **express-validator** for input validation

### Frontend
- **React.js** with functional components and hooks
- **React Router** (Data Router with v7 future flags)
- **Recharts** for data visualizations
- **Context API** for state management

## 📋 Prerequisites

Before running this application, make sure you have the following installed:

- **Node.js** (v14 or higher)
- **MongoDB** (v4.4 or higher)
- **npm** or **yarn**

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd college-feedback-system
```

### 2. Install Dependencies
```bash
# Install root dependencies
npm install

# Install all dependencies (backend + frontend)
npm run install-all
```

### 3. Environment Setup

#### Backend Environment
Create a `.env` file in the `backend` directory:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/feedbackDB
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
```

#### Frontend Environment (Optional)
Create a `.env` file in the `frontend` directory:
```env
VITE_API_URL=http://localhost:5000
```

### 4. Start MongoDB
Make sure MongoDB is running on your system:
```bash
# On Windows
net start MongoDB

# On macOS with Homebrew
brew services start mongodb-community

# On Linux
sudo systemctl start mongod
```

### 5. Seed Sample Data
```bash
cd backend
npm run seed
```

This will create sample users and feedback data for testing.

### 6. Start the Application

#### Option 1: Start Both Backend and Frontend
```bash
# From the root directory
npm run dev
```

#### Option 2: Start Separately
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm start
```

The application will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000

## 👥 Sample Users

After running the seed script, you can use these accounts:

### Admin Account
- **Username**: `admin`
- **Password**: `admin123`
- **Role**: Admin

### Student Accounts
- **Username**: `student_eligible`
- **Password**: `student123`
- **Attendance**: 92% (Eligible for feedback)

- **Username**: `student_ineligible`
- **Password**: `student456`
- **Attendance**: 68% (Not eligible for feedback)

- **Username**: `another_student`
- **Password**: `student789`
- **Attendance**: 85% (Eligible for feedback)

### Teacher Accounts
- **Username**: `teacher1`
- **Password**: `teacher123`
- **Role**: Teacher

- **Username**: `teacher2`
- **Password**: `teacher456`
- **Role**: Teacher

## 📚 API Documentation

### Authentication

#### GET `/api/auth/me`
Basic auth check and user info.

Headers: `Authorization: Basic <base64(username:password)>`

### Feedback (Student)

#### POST `/api/feedback/submit`
Submit feedback (requires 75%+ attendance).

Body:
```json
{ "feedback": "string (<=1000)", "type": "College|Faculty|Campus|Syllabus|Other" }
```

#### GET `/api/feedback/my-feedback`
Get student's feedback history.

#### GET `/api/feedback/eligibility`
Check if student is eligible to submit feedback.

### Admin

#### GET `/api/admin/dashboard/kpis`
#### GET `/api/admin/dashboard/sentiment-breakdown`
#### GET `/api/admin/dashboard/sentiment-by-category`
#### GET `/api/admin/dashboard/submission-trends`
#### GET `/api/admin/dashboard/word-cloud`
#### GET `/api/admin/dashboard/attendance-correlation`
#### GET `/api/admin/feedback`
List feedback with filters and pagination.

#### GET `/api/admin/users`
List users.

#### POST `/api/admin/users/import`
Bulk import users from CSV or Excel (imports users, not feedback).

Headers: `Authorization: Basic <...>` and `Content-Type: multipart/form-data`

Form Data:
- `file`: CSV/XLSX/XLS with columns: `username`, `password`, `role`, `attendancePercentage` (optional for students)

Accepted: `.csv`, `.xlsx`, `.xls`

Sample response:
```json
{ "message": "Import complete", "created": 4, "errors": [{ "row": 5, "message": "Username already exists" }] }
```

CSV example:
```csv
username,password,role,attendancePercentage
admin,admin123,admin,
teacher1,teacher123,teacher,
student_eligible,student123,student,92
student_ineligible,student456,student,68
```

curl example:
```bash
curl -X POST \
  -H "Authorization: Basic $(printf '%s' 'admin:admin123' | base64 | sed 's/^/Basic /')" \
  -F "file=@backend/scripts/sample-users.csv" \
  http://localhost:5000/api/admin/users/import
```

#### GET `/api/admin/teacher-feedbacks`
List all teacher feedback submissions (student and teacher-to-teacher).

#### GET `/api/admin/teacher-feedback-stats`
Aggregated teacher performance statistics.

## 🗄️ Database Schema (Overview)

### Users
```javascript
{ username, password, role: 'student'|'teacher'|'admin', attendancePercentage }
```

### Feedbacks
```javascript
{ feedback, type, sentiment: { score, label }, userId, username, createdAt }
```

### TeacherFeedbacks
```javascript
{ studentId?, submittedByTeacher?, submittedByTeacherId?, teacherId, answers, averageScore, createdAt }
```

## 🔧 Development

### Project Structure
```
college-feedback-system/
├── backend/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── scripts/
│   └── server.js
├── frontend/
│   ├── src/
│   └── vite.config.js
└── README.md
```

### Scripts

Root
- `npm run dev` - Start both backend and frontend
- `npm run server` - Start only backend
- `npm run client` - Start only frontend
- `npm run install-all` - Install all dependencies

Backend
- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm run seed` - Seed sample data

Frontend
- `npm start` - Start dev server
- `npm run build` - Build for production

## 🚀 Deployment

Backend
```bash
cd backend
npm start
```

Frontend
```bash
cd frontend
npm run build
```

Production env vars
```env
NODE_ENV=production
PORT=5000
MONGO_URI=mongodb://your-production-mongo-uri
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
```

## 🆕 Recent Updates
- Teacher feedback UI: condensed tables, expandable answer dropdown, filters (teacher, submitter type, min avg, date range)
- Admin user import: CSV/Excel detection improved; header normalization; clearer errors
- React Router: migrated to Data Router with v7 future flags

---

**Built with ❤️ for better college feedback management**


