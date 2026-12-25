import React, { useContext, useEffect, useState } from 'react'
import AuthContext from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import { IconCalendar } from '../components/PortalIcons'

export default function AdminInterviews() {
  const { authFetch } = useContext(AuthContext)
  const [interviews, setInterviews] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const res = await authFetch('/api/interviews')
      const data = await res.json()
      if (res.ok) setInterviews(Array.isArray(data) ? data : [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const remove = async (id) => {
    if (!confirm('Cancel interview?')) return
    await authFetch('/api/interviews/' + id, {
      method: 'PUT',
      body: JSON.stringify({ status: 'Cancelled' }),
    })
    load()
  }

  return (
    <div className="portal-card">
      <div className="portal-card-header">
        <div>
          <h2 className="portal-card-title">Interviews</h2>
          <p className="portal-card-subtitle">
            Monitor scheduled student interviews across recruiting companies
          </p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-4 text-muted">Loading interviews...</div>
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={<IconCalendar size={22} />}
          title="No interviews scheduled"
          message="Scheduled interview sessions will appear here."
        />
      ) : (
        <div className="portal-table-wrap">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Job Role</th>
                <th>Student</th>
                <th>Company</th>
                <th>Date & Time</th>
                <th>Status</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {interviews.map((it) => (
                <tr key={it._id}>
                  <td className="portal-table-title">{it.jobId?.jobTitle || 'Role'}</td>
                  <td>
                    {it.studentId?.userId?.name || it.studentId?.enrollmentNumber || 'Student'}
                  </td>
                  <td>{it.companyId?.companyName || '—'}</td>
                  <td>
                    {it.interviewDate
                      ? new Date(it.interviewDate).toLocaleDateString()
                      : 'TBD'}{' '}
                    {it.interviewTime || ''}
                  </td>
                  <td>
                    <StatusBadge status={it.status || 'Scheduled'} />
                  </td>
                  <td className="text-end">
                    <button
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => remove(it._id)}
                    >
                      Cancel
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
