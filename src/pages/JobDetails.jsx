import React, { useContext, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import AuthContext from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'

export default function JobDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { authFetch } = useContext(AuthContext)
  const [job, setJob] = useState(null)
  const [student, setStudent] = useState(null)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    const load = async () => {
      const res = await authFetch('/api/jobs/' + id)
      const data = await res.json()
      if (res.ok) setJob(data)

      const res2 = await authFetch('/api/students/me/profile')
      const sdata = await res2.json()
      if (res2.ok) setStudent(sdata)
    }
    load()
  }, [id])

  const checkEligibility = (job, student) => {
    if (!student) return { ok: false, reason: 'Student profile not loaded' }
    if (job.minimumCGPA && student.cgpa < job.minimumCGPA)
      return { ok: false, reason: `Requires minimum CGPA ${job.minimumCGPA}` }
    if (job.maximumBacklogs !== undefined && student.backlogs > job.maximumBacklogs)
      return { ok: false, reason: `Maximum allowed backlogs ${job.maximumBacklogs}` }
    if (job.applicationDeadline && new Date(job.applicationDeadline) < new Date())
      return { ok: false, reason: 'Application deadline passed' }
    if (job.requiredSkills && job.requiredSkills.length) {
      const missing = job.requiredSkills.filter(
        (s) => !(student.skills || []).map((x) => x.toLowerCase()).includes(s.toLowerCase())
      )
      if (missing.length)
        return { ok: false, reason: `Missing skills: ${missing.join(', ')}` }
    }
    return { ok: true }
  }

  const apply = async () => {
    setMsg('')
    const eligibility = checkEligibility(job, student)
    if (!eligibility.ok) {
      setMsg(eligibility.reason)
      return
    }
    const res = await authFetch('/api/applications/apply', {
      method: 'POST',
      body: JSON.stringify({ jobId: job._id }),
    })
    const data = await res.json()
    if (!res.ok) return setMsg(data.message || 'Apply failed')
    setMsg('Applied successfully')
  }

  if (!job) return <div className="portal-card text-center py-5 text-muted">Loading job details...</div>

  return (
    <div>
      <div className="portal-card mb-4">
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-3">
          <div>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary mb-2"
              onClick={() => navigate(-1)}
            >
              ← Back to Jobs
            </button>
            <h2 className="fw-bold mb-1" style={{ color: '#0f172a', fontSize: '1.35rem' }}>
              {job.jobTitle}
            </h2>
            <div className="small text-muted">
              Company: <strong>{job.companyId?.companyName || 'Company'}</strong>{' '}
              {job.location ? `• ${job.location}` : ''}
            </div>
          </div>
          <StatusBadge status={job.status || 'open'} />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-8">
          <div className="portal-card h-100">
            <h5 className="portal-card-title mb-2">Job Overview</h5>
            <p className="text-muted mb-4" style={{ lineHeight: 1.65 }}>
              {job.description || 'No description provided.'}
            </p>
            <h5 className="portal-card-title mb-2">Required Skills</h5>
            {job.requiredSkills && job.requiredSkills.length > 0 ? (
              <div className="d-flex flex-wrap gap-2">
                {job.requiredSkills.map((sk, idx) => (
                  <span key={idx} className="portal-badge portal-badge-info">
                    {sk}
                  </span>
                ))}
              </div>
            ) : (
              <div className="small text-muted">Not specified</div>
            )}
          </div>
        </div>

        <div className="col-12 col-lg-4">
          <div className="portal-card">
            <h5 className="portal-card-title mb-3">Eligibility & Details</h5>
            <div className="d-flex flex-column gap-2 small mb-3">
              <div className="d-flex justify-content-between">
                <span className="text-muted">Minimum CGPA</span>
                <strong>{job.minimumCGPA || '—'}</strong>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-muted">Max Backlogs</span>
                <strong>{job.maximumBacklogs ?? '—'}</strong>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-muted">Salary / Package</span>
                <strong>{job.salary || '—'}</strong>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-muted">Deadline</span>
                <strong>
                  {job.applicationDeadline
                    ? new Date(job.applicationDeadline).toLocaleDateString()
                    : 'N/A'}
                </strong>
              </div>
            </div>
            {msg && <div className="alert alert-info small py-2">{msg}</div>}
            <button className="btn btn-primary w-100" onClick={apply}>
              Apply for this Role
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
