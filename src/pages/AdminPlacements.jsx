import React, { useContext, useEffect, useState } from 'react'
import AuthContext from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import { IconAward } from '../components/PortalIcons'

export default function AdminPlacements() {
  const { authFetch } = useContext(AuthContext)
  const [placements, setPlacements] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const res = await authFetch('/api/placements')
      const data = await res.json()
      if (res.ok) setPlacements(Array.isArray(data) ? data : [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const remove = async (id) => {
    if (!confirm('Delete placement?')) return
    await authFetch('/api/placements/' + id, { method: 'DELETE' })
    load()
  }

  return (
    <div className="portal-card">
      <div className="portal-card-header">
        <div>
          <h2 className="portal-card-title">Placement Records</h2>
          <p className="portal-card-subtitle">
            Verified student placements, companies, and compensation packages
          </p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-4 text-muted">Loading placements...</div>
      ) : placements.length === 0 ? (
        <EmptyState
          icon={<IconAward size={22} />}
          title="No placement records yet"
          message="Confirmed student placement outcomes will appear here."
        />
      ) : (
        <div className="portal-table-wrap">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Student</th>
                <th>Role</th>
                <th>Package</th>
                <th>Status</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {placements.map((p) => (
                <tr key={p._id}>
                  <td className="portal-table-title">
                    {p.companyId?.companyName || 'Company'}
                  </td>
                  <td>
                    {p.studentId?.userId?.name || p.studentId?.enrollmentNumber || 'Student'}
                  </td>
                  <td>{p.jobId?.jobTitle || 'Role'}</td>
                  <td className="fw-semibold">{p.package || '—'}</td>
                  <td>
                    <StatusBadge status={p.status || 'Confirmed'} />
                  </td>
                  <td className="text-end">
                    <button
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => remove(p._id)}
                    >
                      Delete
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
