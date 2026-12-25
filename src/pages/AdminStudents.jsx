import React, { useContext, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AuthContext from '../context/AuthContext'
import EmptyState from '../components/EmptyState'
import { IconSearch, IconUsers } from '../components/PortalIcons'

export default function AdminStudents() {
  const { authFetch } = useContext(AuthContext)
  const [searchParams] = useSearchParams()

  const [students, setStudents] = useState([])
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [branchFilter, setBranchFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async () => {
    try {
      setLoading(true)
      setError('')

      const res = await authFetch('/api/students')
      const data = await res.json()

      if (res.ok) {
        setStudents(Array.isArray(data) ? data : data.students || [])
      } else {
        setError(data.message || 'Failed to load students')
      }
    } catch (err) {
      setError('Unable to connect to backend')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  useEffect(() => {
    const qParam = searchParams.get('q')
    if (qParam !== null) setQuery(qParam)
  }, [searchParams])

  const remove = async (id) => {
    if (!window.confirm('Are you sure you want to delete this student?')) {
      return
    }

    try {
      const res = await authFetch(`/api/students/${id}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        load()
      } else {
        alert('Failed to delete student')
      }
    } catch (err) {
      alert('Backend connection failed')
    }
  }

  const branches = useMemo(() => {
    const set = new Set()
    students.forEach((s) => {
      if (s.branch) set.add(s.branch)
    })
    return Array.from(set).sort()
  }, [students])

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const matchesBranch =
        branchFilter === 'all' || student.branch === branchFilter
      const name = student.userId?.name || student.name || student.fullName || ''
      const email = student.userId?.email || student.email || ''
      const searchable = `${name} ${email} ${student.enrollmentNumber || ''} ${student.course || ''} ${student.branch || ''}`.toLowerCase()
      return matchesBranch && searchable.includes(query.toLowerCase())
    })
  }, [students, branchFilter, query])

  return (
    <div className="portal-card">
      <div className="portal-toolbar">
        <div>
          <h2 className="portal-card-title">Manage Students</h2>
          <p className="portal-card-subtitle">
            View, search, filter, and manage registered student profiles
          </p>
        </div>

        <div className="portal-toolbar-group">
          <div className="position-relative d-flex align-items-center">
            <span className="position-absolute ms-2 text-muted" style={{ pointerEvents: 'none' }}>
              <IconSearch size={14} />
            </span>
            <input
              type="text"
              className="form-control form-control-sm ps-4"
              placeholder="Search name, email, enrollment..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ minWidth: 230 }}
            />
          </div>

          <select
            className="form-select form-select-sm"
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            style={{ width: 150 }}
          >
            <option value="all">All Branches</option>
            {branches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            onClick={load}
          >
            Refresh
          </button>
        </div>
      </div>

      {loading && (
        <div className="text-center py-5 text-muted">Loading students...</div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && (
        filteredStudents.length === 0 ? (
          <EmptyState
            icon={<IconUsers size={22} />}
            title="No students found"
            message="Try adjusting your search query or branch filter."
          />
        ) : (
          <div className="portal-table-wrap">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Email</th>
                  <th>Enrollment Number</th>
                  <th>Course</th>
                  <th>Branch</th>
                  <th>CGPA</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((student) => (
                  <tr key={student._id}>
                    <td className="portal-table-title">
                      {student.userId?.name || student.name || student.fullName || 'N/A'}
                    </td>
                    <td>{student.userId?.email || student.email || 'N/A'}</td>
                    <td>{student.enrollmentNumber || 'N/A'}</td>
                    <td>{student.course || 'N/A'}</td>
                    <td>{student.branch || 'N/A'}</td>
                    <td>{student.cgpa ?? '—'}</td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => remove(student._id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  )
}
