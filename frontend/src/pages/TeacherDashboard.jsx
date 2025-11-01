import React, { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'

export default function TeacherDashboard() {
  const { credentials, user } = useAuth()
  const [teachers, setTeachers] = useState([])
  const [selectedTeacher, setSelectedTeacher] = useState('')
  const [comments, setComments] = useState('')
  const [status, setStatus] = useState('')

  useEffect(() => {
    async function loadTeachers() {
      const res = await fetch('/api/teacher-feedback/teachers', { headers: { Authorization: 'Basic ' + btoa(credentials) } })
      if (res.ok) {
        const data = await res.json()
        const list = (data.teachers || [])
        // Safety: exclude self even if backend filtered already
        const filtered = user?.id ? list.filter(t => t._id !== user.id) : list
        setTeachers(filtered)
      }
    }
    loadTeachers()
  }, [credentials])

  async function submitTeacherFeedback(e) {
    e.preventDefault()
    setStatus('')
    if (!selectedTeacher) { setStatus('Please select a teacher'); return }
    const res = await fetch('/api/teacher-feedback/submit-teacher-feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + btoa(credentials) },
      body: JSON.stringify({ teacherId: selectedTeacher, comments })
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok) { setStatus('Submitted successfully!'); setSelectedTeacher(''); setComments('') }
    else setStatus(data.message || 'Failed to submit')
  }

  return (
    <div className="page">
      <h2>Teacher Dashboard</h2>
      <div className="card">
        <p>Provide feedback about other teachers in your institution.</p>
      </div>
      <div className="card">
        <form className="form" onSubmit={submitTeacherFeedback}>
          <label>Select Teacher
            <select value={selectedTeacher} onChange={e => setSelectedTeacher(e.target.value)} required>
              <option value="">-- Select a Teacher --</option>
              {teachers.map(t => <option key={t._id} value={t._id}>{t.username}</option>)}
            </select>
          </label>
          <label>Comments
            <textarea value={comments} onChange={e => setComments(e.target.value)} rows={5} placeholder="Write your feedback about this teacher..." />
          </label>
          <button type="submit" disabled={!selectedTeacher}>Submit Teacher Feedback</button>
          {status && <div className="status">{status}</div>}
        </form>
      </div>
    </div>
  )
}


