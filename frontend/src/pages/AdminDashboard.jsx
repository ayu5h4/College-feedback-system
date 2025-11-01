import React, { useEffect, useMemo, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { Doughnut, Bar, Line, Scatter } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement
} from 'chart.js'

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, BarElement)

export default function AdminDashboard() {
  const { credentials } = useAuth()
  const authHeader = useMemo(() => ({ Authorization: 'Basic ' + btoa(credentials) }), [credentials])
  const [kpis, setKpis] = useState(null)
  const [sentimentBreakdown, setSentimentBreakdown] = useState([])
  const [sentimentByCategory, setSentimentByCategory] = useState([])
  const [trends, setTrends] = useState([])
  const [wordCloud, setWordCloud] = useState([])
  const [correlation, setCorrelation] = useState([])
  const [feedbacks, setFeedbacks] = useState([])
  const [filters, setFilters] = useState({ type: 'all', sentiment: 'all', username: '', sortBy: 'createdAt', sortOrder: 'desc' })
  const [teacherFeedbacks, setTeacherFeedbacks] = useState([])
  const [teacherStats, setTeacherStats] = useState([])
  const [activeTab, setActiveTab] = useState('general')
  const [importStatus, setImportStatus] = useState('')
  const [expanded, setExpanded] = useState(() => new Set())

  function toggleRow(id) {
    setExpanded(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  

  useEffect(() => {
    async function load() {
      const [k, sb, sbc, tr, wc, corr, tf, ts] = await Promise.all([
        fetch('/api/admin/dashboard/kpis', { headers: authHeader }).then(r => r.json()),
        fetch('/api/admin/dashboard/sentiment-breakdown', { headers: authHeader }).then(r => r.json()),
        fetch('/api/admin/dashboard/sentiment-by-category', { headers: authHeader }).then(r => r.json()),
        fetch('/api/admin/dashboard/submission-trends', { headers: authHeader }).then(r => r.json()),
        fetch('/api/admin/dashboard/word-cloud', { headers: authHeader }).then(r => r.json()),
        fetch('/api/admin/dashboard/attendance-correlation', { headers: authHeader }).then(r => r.json()),
        fetch('/api/admin/teacher-feedbacks', { headers: authHeader }).then(r => r.json()),
        fetch('/api/admin/teacher-feedback-stats', { headers: authHeader }).then(r => r.json())
      ])
      setKpis(k)
      setSentimentBreakdown(sb.breakdown || [])
      setSentimentByCategory(sbc.sentimentByCategory || [])
      setTrends(tr.trends || [])
      setWordCloud(wc.wordCloud || [])
      setCorrelation(corr.correlationData || [])
      setTeacherFeedbacks(tf.feedbacks || [])
      setTeacherStats(ts.stats || [])
    }
    load()
  }, [authHeader])

  async function loadTable() {
    const params = new URLSearchParams(filters)
    const res = await fetch(`/api/admin/feedback?${params.toString()}`, { headers: authHeader })
    const data = await res.json()
    setFeedbacks(data.feedbacks || [])
  }
  useEffect(() => { loadTable() }, [filters])

  const donutData = useMemo(() => ({
    labels: sentimentBreakdown.map(d => d.label),
    datasets: [{ data: sentimentBreakdown.map(d => d.percentage), backgroundColor: ['#22c55e', '#ef4444', '#64748b'] }]
  }), [sentimentBreakdown])

  const stackedData = useMemo(() => {
    const categories = [...new Set(sentimentByCategory.map(c => c._id))]
    const sentiments = ['positive', 'negative', 'neutral']
    const datasets = sentiments.map((s, i) => ({
      label: s,
      backgroundColor: ['#22c55e', '#ef4444', '#64748b'][i],
      data: categories.map(cat => (sentimentByCategory.find(x => x._id === cat)?.sentiments.find(y => y.sentiment === s)?.count || 0))
    }))
    return { labels: categories, datasets }
  }, [sentimentByCategory])

  const lineData = useMemo(() => ({
    labels: trends.map(t => `${t._id.year}-${t._id.month}-${t._id.day}`),
    datasets: [{ label: 'Submissions', data: trends.map(t => t.count), borderColor: '#3b82f6' }]
  }), [trends])

  const scatterData = useMemo(() => ({
    datasets: [{ label: 'Attendance vs Sentiment', data: correlation.map(c => ({ x: c.attendancePercentage, y: c.sentimentScore })), backgroundColor: '#a855f7' }]
  }), [correlation])

  return (
    <div className="page">
      <h2>Admin Dashboard</h2>

      <div className="card" style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={() => setActiveTab('general')} style={{ padding: '8px 16px', background: activeTab === 'general' ? 'var(--primary)' : 'transparent', color: activeTab === 'general' ? 'white' : 'var(--fg)', border: '1px solid var(--primary)' }}>General Feedback</button>
          <button onClick={() => setActiveTab('teacher')} style={{ padding: '8px 16px', background: activeTab === 'teacher' ? 'var(--primary)' : 'transparent', color: activeTab === 'teacher' ? 'white' : 'var(--fg)', border: '1px solid var(--primary)' }}>Teacher Feedback</button>
        </div>
      </div>

      {activeTab === 'general' ? (
      <>
          {kpis && (
            <div className="kpi-grid">
              <div className="kpi-card"><div className="kpi-title">Total Feedbacks</div><div className="kpi-value">{kpis.totalFeedbacks}</div></div>
              <div className="kpi-card"><div className="kpi-title">Last 30 Days</div><div className="kpi-value">{kpis.recentFeedbacks}</div></div>
              <div className="kpi-card"><div className="kpi-title">Overall Sentiment</div><div className="kpi-value">{kpis.overallSentiment}%</div></div>
              <div className="kpi-card"><div className="kpi-title">Most Common</div><div className="kpi-value">{kpis.mostCommonCategory}</div></div>
              <div className="kpi-card"><div className="kpi-title">Needs Attention</div><div className="kpi-value">{kpis.categoryNeedingAttention}</div></div>
            </div>
          )}

          <div className="charts-grid">
            <div className="card"><h3>Sentiment Distribution</h3><Doughnut data={donutData} /></div>
            <div className="card"><h3>Sentiment Per Category</h3><Bar data={stackedData} options={{ scales: { x: { stacked: true }, y: { stacked: true } } }} /></div>
            <div className="card"><h3>Submission Trends</h3><Line data={lineData} /></div>
            <div className="card"><h3>Attendance Correlation</h3><Scatter data={scatterData} /></div>
            <div className="card wordcloud"><h3>Common Pain Points</h3>
              <div className="word-cloud">
                {wordCloud.map(w => (
                  <span key={w.word} style={{ fontSize: Math.max(12, w.frequency * 2) }}>{w.word}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <h3>Feedback Explorer</h3>
            <div className="filters">
              <select value={filters.type} onChange={e => setFilters(f => ({ ...f, type: e.target.value }))}>
                <option value="all">All Types</option>
                <option>College</option>
                <option>Faculty</option>
                <option>Campus</option>
                <option>Syllabus</option>
                <option>Other</option>
              </select>
              <select value={filters.sentiment} onChange={e => setFilters(f => ({ ...f, sentiment: e.target.value }))}>
                <option value="all">All Sentiments</option>
                <option value="positive">Positive</option>
                <option value="negative">Negative</option>
                <option value="neutral">Neutral</option>
              </select>
              <input placeholder="Username" value={filters.username} onChange={e => setFilters(f => ({ ...f, username: e.target.value }))} />
              <select value={filters.sortBy} onChange={e => setFilters(f => ({ ...f, sortBy: e.target.value }))}>
                <option value="createdAt">Date</option>
                <option value="sentiment.score">Sentiment Score</option>
              </select>
              <select value={filters.sortOrder} onChange={e => setFilters(f => ({ ...f, sortOrder: e.target.value }))}>
                <option value="desc">Desc</option>
                <option value="asc">Asc</option>
              </select>
            </div>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Type</th>
                    <th>Sentiment</th>
                    <th>Message</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {feedbacks.map(f => (
                    <tr key={f._id}>
                      <td>{f.username}</td>
                      <td>{f.type}</td>
                      <td>{typeof f.sentiment?.score === 'number' ? f.sentiment.score : ''}</td>
                      <td title={f.feedback}>{(f.feedback || '').slice(0, 80)}{(f.feedback || '').length > 80 ? '…' : ''}</td>
                      <td>{new Date(f.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="card">
            <h3>Teacher Feedback Statistics</h3>
            <div className="table-scroll">
              <table className="table table--teacher table--condensed" style={{ tableLayout: 'fixed' }}>
              <thead>
                <tr>
                  <th style={{ width: 200 }}>Teacher</th>
                  <th>Total Feedbacks</th>
                  <th>Average Score</th>
                  <th>Syllabus Coverage</th>
                  <th>Beyond Syllabus</th>
                  <th>Interactive Sessions</th>
                  <th>MOOCs Usage</th>
                  <th>Mentorship</th>
                  <th>Practical Training</th>
                  <th>Creativity</th>
                  <th>Beyond Classroom</th>
                  <th>Counseling</th>
                  <th>Fair Evaluation</th>
                </tr>
              </thead>
              <tbody>
                {teacherStats.map(s => (
                  <tr key={s._id}>
                    <td>{s.teacherName}</td>
                    <td>{s.totalFeedbacks}</td>
                    <td><strong>{(s.averageScore || 0).toFixed(2)}</strong></td>
                    <td>{(s.syllabusCoverage || 0).toFixed(2)}</td>
                    <td>{(s.beyondSyllabus || 0).toFixed(2)}</td>
                    <td>{(s.interactiveSessions || 0).toFixed(2)}</td>
                    <td>{(s.moocsUsage || 0).toFixed(2)}</td>
                    <td>{(s.mentorship || 0).toFixed(2)}</td>
                    <td>{(s.practicalTraining || 0).toFixed(2)}</td>
                    <td>{(s.creativityEncouragement || 0).toFixed(2)}</td>
                    <td>{(s.beyondClassroom || 0).toFixed(2)}</td>
                    <td>{(s.counseling || 0).toFixed(2)}</td>
                    <td>{(s.fairEvaluation || 0).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h3>All Teacher Feedbacks</h3>
            <div className="filters" style={{ marginTop: '-8px' }}>
              <form onSubmit={async e => {
                e.preventDefault()
                setImportStatus('')
                const form = e.currentTarget
                const fd = new FormData(form)
                const res = await fetch('/api/admin/users/import', { method: 'POST', headers: authHeader, body: fd })
                const data = await res.json().catch(() => ({}))
                if (res.ok) setImportStatus(`Imported ${data.created} users${(data.errors||[]).length ? `, ${data.errors.length} errors` : ''}`)
                else setImportStatus(data.message || 'Import failed')
              }}>
                <input type="file" name="file" accept=".csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" required />
                <button type="submit">Import Users (CSV/Excel)</button>
              </form>
              {importStatus && <div className="status">{importStatus}</div>}
            </div>
            <div className="table-scroll">
            <table className="table table--teacher table--condensed" style={{ tableLayout: 'fixed' }}>
              <thead>
                <tr>
                  <th style={{ width: 28 }}></th>
                  <th>Submitted By</th>
                  <th>Teacher</th>
                  <th style={{ width: 380 }}>Comments</th>
                  <th>Average</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {teacherFeedbacks.map(f => (
                  <>
                    <tr key={f._id} className="row-click" onClick={() => toggleRow(f._id)}>
                      <td className="caret">{expanded.has(f._id) ? '▾' : '▸'}</td>
                      <td>{f.submittedByTeacher ? `Teacher: ${f.submittedByTeacherName || f.submittedByTeacherId?.username}` : `Student: ${f.studentName || f.studentId?.username}`}</td>
                      <td>{f.teacherName || f.teacherId?.username}</td>
                      <td style={{ maxWidth: 360, whiteSpace: 'pre-wrap' }}>{f.comments || ''}</td>
                      <td><strong>{(f.averageScore || 0).toFixed(2)}</strong></td>
                      <td>{new Date(f.createdAt).toLocaleString()}</td>
                    </tr>
                    {expanded.has(f._id) && (
                      <tr className="details-row" key={`${f._id}-details`}>
                        <td colSpan={6}>
                          <div className="details-grid">
                            <div><span className="muted">Syllabus Coverage</span><div>{f.answers?.syllabusCoverage ?? '-'}</div></div>
                            <div><span className="muted">Beyond Syllabus</span><div>{f.answers?.beyondSyllabus ?? '-'}</div></div>
                            <div><span className="muted">Interactive Sessions</span><div>{f.answers?.interactiveSessions ?? '-'}</div></div>
                            <div><span className="muted">MOOCs Usage</span><div>{f.answers?.moocsUsage ?? '-'}</div></div>
                            <div><span className="muted">Mentorship</span><div>{f.answers?.mentorship ?? '-'}</div></div>
                            <div><span className="muted">Practical Training</span><div>{f.answers?.practicalTraining ?? '-'}</div></div>
                            <div><span className="muted">Creativity Encouragement</span><div>{f.answers?.creativityEncouragement ?? '-'}</div></div>
                            <div><span className="muted">Beyond Classroom</span><div>{f.answers?.beyondClassroom ?? '-'}</div></div>
                            <div><span className="muted">Counseling</span><div>{f.answers?.counseling ?? '-'}</div></div>
                            <div><span className="muted">Fair Evaluation</span><div>{f.answers?.fairEvaluation ?? '-'}</div></div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
              </table>
            </div>
          </div>
        </>
      )}
      </div>
  )
}


