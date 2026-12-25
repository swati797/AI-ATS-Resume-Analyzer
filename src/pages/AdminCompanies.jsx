import React, { useContext, useEffect, useMemo, useState } from 'react'
import AuthContext from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import { IconBuilding, IconPlus, IconSearch } from '../components/PortalIcons'

export default function AdminCompanies() {
  const { authFetch } = useContext(AuthContext)
  const [companies, setCompanies] = useState([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({
    companyName: '',
    industry: '',
    location: '',
    website: '',
  })

  const load = async () => {
    setLoading(true)
    try {
      const res = await authFetch('/api/companies')
      const data = await res.json()
      if (res.ok) setCompanies(Array.isArray(data) ? data : [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const remove = async (id) => {
    if (!confirm('Delete company?')) return
    await authFetch('/api/companies/' + id, { method: 'DELETE' })
    load()
  }

  const setApproval = async (id, val) => {
    await authFetch('/api/companies/' + id, {
      method: 'PUT',
      body: JSON.stringify({ approvalStatus: val }),
    })
    load()
  }

  const createCompany = async (e) => {
    e.preventDefault()
    if (!form.companyName.trim()) return
    const res = await authFetch('/api/companies', {
      method: 'POST',
      body: JSON.stringify(form),
    })
    if (res.ok) {
      setModalOpen(false)
      setForm({ companyName: '', industry: '', location: '', website: '' })
      load()
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return companies.filter((c) =>
      `${c.companyName || ''} ${c.industry || ''} ${c.location || ''}`
        .toLowerCase()
        .includes(q)
    )
  }, [companies, query])

  return (
    <div className="portal-card">
      <div className="portal-toolbar">
        <div>
          <h2 className="portal-card-title">Companies</h2>
          <p className="portal-card-subtitle">
            Manage recruiting partners and approve company profiles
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
              placeholder="Search companies..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ minWidth: 200 }}
            />
          </div>
          <button
            className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
            onClick={() => setModalOpen(true)}
          >
            <IconPlus size={15} />
            <span>Add Company</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-4 text-muted">Loading companies...</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<IconBuilding size={22} />}
          title="No companies found"
          message="Add a partner company or adjust your search."
        />
      ) : (
        <div className="portal-table-wrap">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Company Name</th>
                <th>Industry</th>
                <th>Location</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c._id}>
                  <td className="portal-table-title">{c.companyName}</td>
                  <td>{c.industry || '—'}</td>
                  <td>{c.location || '—'}</td>
                  <td>
                    <StatusBadge
                      status={c.approvalStatus === false ? 'Pending' : 'Approved'}
                    />
                  </td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-2 flex-wrap justify-content-end">
                      <button
                        className="btn btn-sm btn-outline-success"
                        onClick={() => setApproval(c._id, true)}
                      >
                        Approve
                      </button>
                      <button
                        className="btn btn-sm btn-outline-warning"
                        onClick={() => setApproval(c._id, false)}
                      >
                        Reject
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => remove(c._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="portal-modal-backdrop" role="dialog" aria-modal="true" aria-label="Add Company">
          <div className="portal-modal">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Add Company</h5>
              <button type="button" className="btn-close" onClick={() => setModalOpen(false)} aria-label="Close" />
            </div>
            <form onSubmit={createCompany}>
              <div className="mb-3">
                <label className="form-label small">Company Name *</label>
                <input
                  className="form-control"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label small">Industry</label>
                <input
                  className="form-control"
                  value={form.industry}
                  onChange={(e) => setForm({ ...form, industry: e.target.value })}
                />
              </div>
              <div className="mb-3">
                <label className="form-label small">Location</label>
                <input
                  className="form-control"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>
              <div className="mb-3">
                <label className="form-label small">Website</label>
                <input
                  className="form-control"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                />
              </div>
              <div className="d-flex justify-content-end gap-2">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Company
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
