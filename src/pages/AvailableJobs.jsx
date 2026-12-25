import React, { useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import AuthContext from '../context/AuthContext'
import JobCard from '../components/JobCard'
import EmptyState from '../components/EmptyState'
import { IconBriefcase, IconSearch } from '../components/PortalIcons'

export default function AvailableJobs() {
  const { authFetch } = useContext(AuthContext)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [jobs, setJobs] = useState([])
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)

  const load = async (qOverride) => {
    setLoading(true)
    try {
      const q = new URLSearchParams()
      const term = qOverride !== undefined ? qOverride : query
      if (term) q.set('q', term)
      const res = await authFetch('/api/jobs?' + q.toString())
      const data = await res.json()
      if (res.ok) setJobs(Array.isArray(data) ? data : [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const initialQ = searchParams.get('q') || ''
    setQuery(initialQ)
    load(initialQ)
  }, [searchParams])

  const search = async (e) => {
    e.preventDefault()
    load()
  }

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (job.status || 'open').toLowerCase() === statusFilter
      const q = query.trim().toLowerCase()
      const matchesQuery =
        !q ||
        (job.jobTitle || '').toLowerCase().includes(q) ||
        (job.companyId?.companyName || '').toLowerCase().includes(q) ||
        (job.location || '').toLowerCase().includes(q)
      return matchesStatus && matchesQuery
    })
  }, [jobs, statusFilter, query])

  return (
    <div>
      <div className="portal-card mb-4">
        <div className="portal-toolbar mb-0">
          <div>
            <h2 className="portal-card-title">Available Campus Jobs</h2>
            <p className="portal-card-subtitle">
              Explore open roles, check CGPA criteria, and submit applications
            </p>
          </div>
          <form className="portal-toolbar-group" onSubmit={search}>
            <div className="position-relative d-flex align-items-center">
              <span className="position-absolute ms-2 text-muted" style={{ pointerEvents: 'none' }}>
                <IconSearch size={15} />
              </span>
              <input
                className="form-control form-control-sm ps-4"
                placeholder="Search role, company, or location"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                style={{ minWidth: 230 }}
              />
            </div>
            <select
              className="form-select form-select-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ width: 130 }}
            >
              <option value="all">All Status</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
            <button className="btn btn-primary btn-sm px-3" type="submit">
              Search
            </button>
          </form>
        </div>
      </div>

      {loading ? (
        <div className="portal-card text-center py-5 text-muted">Loading available jobs...</div>
      ) : filteredJobs.length === 0 ? (
        <div className="portal-card">
          <EmptyState
            icon={<IconBriefcase size={22} />}
            title="No jobs found"
            message="Try clearing your search filter or check back soon for new drives."
          />
        </div>
      ) : (
        <div className="row g-3">
          {filteredJobs.map((job) => (
            <div className="col-12 col-md-6" key={job._id}>
              <JobCard
                job={job}
                onApply={() => navigate(`/student/jobs/${job._id}`)}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
