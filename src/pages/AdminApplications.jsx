import React, { useContext, useEffect, useMemo, useState } from 'react'
import AuthContext from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import { IconFileText, IconSearch } from '../components/PortalIcons'

export default function AdminApplications() {
  const { authFetch } = useContext(AuthContext)
  const [applications, setApplications] = useState([])
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const res = await authFetch('/api/applications')
      const data = await res.json()
      if (res.ok) setApplications(Array.isArray(data) ? data : [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const updateStatus = async (id, status) => {
    await authFetch('/api/applications/' + id, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    })
    load()
  }

  const filtered = useMemo(() => {
    return applications.filter((a) => {
      const matchesStatus = statusFilter === 'all' || a.status === statusFilter
      const q = query.trim().toLowerCase()
      const text = `${a.jobId?.jobTitle || ''} ${a.studentId?.enrollmentNumber || ''} ${a.studentId?.userId?.name || ''}`.toLowerCase()
      return matchesStatus && (!q || text.includes(q))
    })
  }, [applications, statusFilter, query])

  return (
    <div className="portal-card">
      <div className="portal-toolbar">
        <div>
          <h2 className="portal-card-title">Applications</h2>
          <p className="portal-card-subtitle">
            Review student applications and update recruitment stage statuses
          </p>
        </div>

        <div className="portal-toolbar-group">
          <div className="position-relative d-flex align-items-center">
            <span className="position-absolute ms-2 text-muted" style={{ pointerEvents: 'none' }}>
              <IconSearch size={14} />
            </span>
            <input
              type="search"
              className="form-control form-control-sm ps-4"
              placeholder="Search student or job..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ minWidth: 200 }}
            />
          </div>
          <select
            className="form-select form-select-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: 150 }}
          >
            <option value="all">All Statuses</option>
            <option value="Applied">Applied</option>
            <option value="Under Review">Under Review</option>
            <option value="Shortlisted">Shortlisted</option>
            <option value="Rejected">Rejected</option>
            <option value="Selected">Selected</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-4 text-muted">Loading applications...</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<IconFileText size={22} />}
          title="No applications found"
          message="Applications submitted by students will appear here."
        />
      ) : (
        <div className="portal-table-wrap">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Job Title</th>
                <th>Student</th>
                <th>Applied Date</th>
                <th>Status</th>
                <th className="text-end">Update Stage</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a._id}>
                  <td className="portal-table-title">{a.jobId?.jobTitle || 'Role'}</td>
                  <td>
                    {a.studentId?.enrollmentNumber || '—'}
                    {a.studentId?.userId?.name ? ` — ${a.studentId.userId.name}` : ''}
                  </td>
                  <td>
                    {a.applicationDate
                      ? new Date(a.applicationDate).toLocaleString()
                      : '—'}
                  </td>
                  <td>
                    <StatusBadge status={a.status || 'Applied'} />
                  </td>
                  <td className="text-end">
                    <select
                      className="form-select form-select-sm d-inline-block"
                      style={{ width: 160 }}
                      value={a.status}
                      onChange={(e) => updateStatus(a._id, e.target.value)}
                    >
                      <option>Applied</option>
                      <option>Under Review</option>
                      <option>Shortlisted</option>
                      <option>Rejected</option>
                      <option>Selected</option>
                    </select>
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
