import React, { useContext, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AuthContext from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import { IconFileText, IconSearch } from '../components/PortalIcons'

export default function MyApplications() {
  const { authFetch } = useContext(AuthContext)
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const resS = await authFetch('/api/students/me/profile')
        const sdata = await resS.json()
        if (!resS.ok) return
        const res = await authFetch('/api/applications?studentId=' + sdata._id)
        const data = await res.json()
        if (res.ok) setApplications(Array.isArray(data) ? data : [])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const filtered = useMemo(() => {
    return applications.filter((a) => {
      const matchesStatus = statusFilter === 'all' || a.status === statusFilter
      const q = query.trim().toLowerCase()
      const text = `${a.jobId?.jobTitle || ''} ${a.jobId?.companyId?.companyName || ''} ${a.status || ''}`.toLowerCase()
      return matchesStatus && (!q || text.includes(q))
    })
  }, [applications, statusFilter, query])

  return (
    <div className="portal-card">
      <div className="portal-toolbar">
        <div>
          <h2 className="portal-card-title">My Applications</h2>
          <p className="portal-card-subtitle">
            Track the real-time status of every campus job you have applied to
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
              placeholder="Search role or company..."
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
            <option value="Selected">Selected</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-4 text-muted">Loading applications...</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<IconFileText size={22} />}
          title="No applications found"
          message="Browse open campus drives and apply to track your progress here."
          action={
            <Link to="/student/jobs" className="btn btn-primary btn-sm">
              Browse Jobs
            </Link>
          }
        />
      ) : (
        <div className="portal-table-wrap">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Job Title</th>
                <th>Company</th>
                <th>Applied On</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a._id}>
                  <td className="portal-table-title">{a.jobId?.jobTitle || 'Role'}</td>
                  <td>{a.jobId?.companyId?.companyName || '—'}</td>
                  <td>
                    {a.applicationDate
                      ? new Date(a.applicationDate).toLocaleDateString()
                      : '—'}
                  </td>
                  <td>
                    <StatusBadge status={a.status || 'Applied'} />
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
