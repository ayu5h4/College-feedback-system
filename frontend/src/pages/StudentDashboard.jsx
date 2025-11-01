import React, { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'

export default function StudentDashboard() {
  const { credentials } = useAuth()
  const [eligible, setEligible] = useState(false)
  const [attendance, setAttendance] = useState(0)
  const [type, setType] = useState('College')
  const [feedback, setFeedback] = useState('')
  const [status, setStatus] = useState('')

  // Teacher feedback state
  const [activeTab, setActiveTab] = useState('general')
  const [teachers, setTeachers] = useState([])
  const [selectedTeacher, setSelectedTeacher] = useState('')
  const [teacherComments, setTeacherComments] = useState('')
  const [teacherAnswers, setTeacherAnswers] = useState({
    syllabusCoverage: 3,
    beyondSyllabus: 3,
    interactiveSessions: 3,
    moocsUsage: 3,
    mentorship: 3,
    practicalTraining: 3,
    creativityEncouragement: 3,
    beyondClassroom: 3,
    counseling: 3,
    fairEvaluation: 3
  })
  const [teacherStatus, setTeacherStatus] = useState('')

  useEffect(() => {
    async function loadEligibility() {
      const res = await fetch('/api/feedback/eligibility', { headers: { Authorization: 'Basic ' + btoa(credentials) } })
      if (!res.ok) return
      const data = await res.json()
      setEligible(data.isEligible)
      setAttendance(data.attendancePercentage)
    }
    async function loadTeachers() {
      const res = await fetch('/api/teacher-feedback/teachers', { headers: { Authorization: 'Basic ' + btoa(credentials) } })
      if (res.ok) {
        const data = await res.json()
        setTeachers(data.teachers || [])
      }
    }
    loadEligibility()
    loadTeachers()
  }, [credentials])

  async function submitFeedback(e) {
    e.preventDefault()
    setStatus('')
    const res = await fetch('/api/feedback/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Basic ' + btoa(credentials)
      },
      body: JSON.stringify({ type, feedback })
    })
    if (res.ok) setStatus('Submitted!')
    else {
      const err = await res.json().catch(() => ({}))
      setStatus(err.message || 'Failed to submit')
    }
  }

  async function submitTeacherFeedback(e) {
    e.preventDefault()
    setTeacherStatus('')
    if (!selectedTeacher) {
      setTeacherStatus('Please select a teacher')
      return
    }
    const res = await fetch('/api/teacher-feedback/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Basic ' + btoa(credentials)
      },
      body: JSON.stringify({ 
        teacherId: selectedTeacher,
        comments: teacherComments,
        answers: teacherAnswers
      })
    })
    if (res.ok) {
      setTeacherStatus('Submitted successfully!')
      setSelectedTeacher('')
      setTeacherComments('')
      setTeacherAnswers({
        syllabusCoverage: 3,
        beyondSyllabus: 3,
        interactiveSessions: 3,
        moocsUsage: 3,
        mentorship: 3,
        practicalTraining: 3,
        creativityEncouragement: 3,
        beyondClassroom: 3,
        counseling: 3,
        fairEvaluation: 3
      })
    } else {
      const err = await res.json().catch(() => ({}))
      setTeacherStatus(err.message || 'Failed to submit')
    }
  }

  const teacherQuestions = [
    { key: 'syllabusCoverage', label: 'Has the Teacher covered the entire Syllabus as prescribed by the University/ College/ Board?' },
    { key: 'beyondSyllabus', label: 'Has the Teacher covered relevant topics beyond the syllabus' },
    { key: 'interactiveSessions', label: 'Effectiveness of Teaching-Learning in terms of: Interactive classroom/Laboratory sessions/Use of modern teaching aids' },
    { key: 'moocsUsage', label: 'Effective use of MOOCs' },
    { key: 'mentorship', label: 'Mentor/Guide the students to excel in his/her subject/profession/is the teacher your Role Model' },
    { key: 'practicalTraining', label: 'Support for the development of Students\' skill Practical demonstration/Hands-on training' },
    { key: 'creativityEncouragement', label: 'Encourages creativity, out of box thinking, innovation and queries on emerging areas' },
    { key: 'beyondClassroom', label: 'Willingness to offer help and advice to students beyond the classroom and multidisciplinary areas' },
    { key: 'counseling', label: 'Counseling of students to face societal and professional challenges' },
    { key: 'fairEvaluation', label: 'Has the teacher shown fairness in the evaluation' }
  ]

  return (
    <div className="page">
      <h2>Student Dashboard</h2>
      <div className="card">
        <div>Your attendance: {attendance}%</div>
        {!eligible && (
          <div className="warning">You must have at least 75% attendance to submit feedback.</div>
        )}
      </div>

      <div className="card">
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          <button onClick={() => setActiveTab('general')} style={{ padding: '8px 16px', background: activeTab === 'general' ? 'var(--primary)' : 'transparent', color: activeTab === 'general' ? 'white' : 'var(--fg)', border: '1px solid var(--primary)' }}>General Feedback</button>
          <button onClick={() => setActiveTab('teacher')} style={{ padding: '8px 16px', background: activeTab === 'teacher' ? 'var(--primary)' : 'transparent', color: activeTab === 'teacher' ? 'white' : 'var(--fg)', border: '1px solid var(--primary)' }}>Teacher Feedback</button>
        </div>

        {activeTab === 'general' ? (
          <form className="form" onSubmit={submitFeedback}>
            <label>Type
              <select value={type} onChange={e => setType(e.target.value)} disabled={!eligible}>
                <option>College</option>
                <option>Faculty</option>
                <option>Campus</option>
                <option>Syllabus</option>
                <option>Other</option>
              </select>
            </label>
            <label>Feedback
              <textarea value={feedback} onChange={e => setFeedback(e.target.value)} rows={5} disabled={!eligible} />
            </label>
            <button type="submit" disabled={!eligible}>Submit</button>
            {status && <div className="status">{status}</div>}
          </form>
        ) : (
          <form className="form" onSubmit={submitTeacherFeedback}>
            <label>Select Teacher
              <select value={selectedTeacher} onChange={e => setSelectedTeacher(e.target.value)} disabled={!eligible} required>
                <option value="">-- Select a Teacher --</option>
                {teachers.map(t => (
                  <option key={t._id} value={t._id}>{t.username}</option>
                ))}
              </select>
            </label>

            {teacherQuestions.map((q, idx) => (
              <label key={q.key}>
                {idx + 1}. {q.label}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
                  <input type="range" min="1" max="5" value={teacherAnswers[q.key]} onChange={e => setTeacherAnswers({ ...teacherAnswers, [q.key]: parseInt(e.target.value) })} disabled={!eligible} style={{ flex: 1 }} />
                  <span style={{ minWidth: '60px', textAlign: 'center', fontWeight: 'bold' }}>{teacherAnswers[q.key]}</span>
                </div>
              </label>
            ))}

            <label>Comments (optional)
              <textarea value={teacherComments} onChange={e => setTeacherComments(e.target.value)} rows={5} disabled={!eligible} placeholder="Write any additional comments..." />
            </label>
            <button type="submit" disabled={!eligible || !selectedTeacher}>Submit Teacher Feedback</button>
            {teacherStatus && <div className="status">{teacherStatus}</div>}
          </form>
        )}
      </div>
    </div>
  )
}


