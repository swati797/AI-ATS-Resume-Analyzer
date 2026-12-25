import React, { useContext, useEffect, useState } from 'react'
import AuthContext from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import { IconCalendar } from '../components/PortalIcons'

export default function Interviews() {
  const { authFetch } = useContext(AuthContext)
  const [interviews, setInterviews] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const resS = await authFetch('/api/students/me/profile')
        const sdata = await resS.json()
        if (!resS.ok) return
        const res = await authFetch('/api/interviews?studentId=' + sdata._id)
        const data = await res.json()
        if (res.ok) setInterviews(Array.isArray(data) ? data : [])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <div className="portal-card">
      <div className="portal-card-header">
        <div>
          <h2 className="portal-card-title">Interview Schedule</h2>
          <p className="portal-card-subtitle">
            Upcoming and past interview dates, modes, and joining links
          </p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-4 text-muted">Loading interviews...</div>
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={<IconCalendar size={22} />}
          title="No interviews scheduled"
          message="Your scheduled interview rounds will appear here once shortlisted."
        />
      ) : (
        <div className="portal-table-wrap">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Role</th>
                <th>Company</th>
                <th>Date & Time</th>
                <th>Mode & Venue / Link</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {interviews.map((it) => (
                <tr key={it._id}>
                  <td className="portal-table-title">{it.jobId?.jobTitle || 'Role'}</td>
                  <td>{it.companyId?.companyName || '—'}</td>
                  <td>
                    {it.interviewDate
                      ? new Date(it.interviewDate).toLocaleDateString()
                      : 'TBD'}{' '}
                    {it.interviewTime ? `at ${it.interviewTime}` : ''}
                  </td>
                  <td>
                    <span className="fw-semibold">{it.mode || 'Online'}</span>
                    {(it.location || it.meetingLink) && (
                      <div className="small text-muted">
                        {it.meetingLink ? (
                          <a href={it.meetingLink} target="_blank" rel="noreferrer">
                            {it.meetingLink}
                          </a>
                        ) : (
                          it.location
                        )}
                      </div>
                    )}
                  </td>
                  <td>
                    <StatusBadge status={it.status || 'Scheduled'} />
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
