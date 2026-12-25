import React, { useContext, useEffect, useState } from 'react'
import AuthContext from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import { IconAward } from '../components/PortalIcons'

export default function PlacementResult() {
  const { authFetch } = useContext(AuthContext)
  const [placements, setPlacements] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const resS = await authFetch('/api/students/me/profile')
        const sdata = await resS.json()
        if (!resS.ok) return
        const res = await authFetch('/api/placements?studentId=' + sdata._id)
        const data = await res.json()
        if (res.ok) setPlacements(Array.isArray(data) ? data : [])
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
          <h2 className="portal-card-title">Placement Result</h2>
          <p className="portal-card-subtitle">
            Verified campus placement offers and package details
          </p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-4 text-muted">Loading placement records...</div>
      ) : placements.length === 0 ? (
        <EmptyState
          icon={<IconAward size={22} />}
          title="No placement records yet"
          message="Your confirmed placement offers will appear here once finalized."
        />
      ) : (
        <div className="portal-table-wrap">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Job Role</th>
                <th>Company</th>
                <th>Package</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {placements.map((p) => (
                <tr key={p._id}>
                  <td className="portal-table-title">{p.jobId?.jobTitle || 'Role'}</td>
                  <td>{p.companyId?.companyName || '—'}</td>
                  <td className="fw-semibold">{p.package || '—'}</td>
                  <td>
                    <StatusBadge status={p.status || 'Confirmed'} />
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
