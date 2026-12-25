import React from 'react'
import StatusBadge from './StatusBadge'

export default function JobCard({ job, onApply }) {
  return (
    <div className="portal-card portal-card-hover h-100 d-flex flex-column justify-content-between">
      <div>
        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
          <div>
            <h5 className="fw-bold mb-1" style={{ fontSize: '1.02rem', color: '#0f172a' }}>
              {job.jobTitle}
            </h5>
            <div className="small" style={{ color: '#64748b' }}>
              {job.companyId?.companyName || 'Company'} {job.location ? `• ${job.location}` : ''}
            </div>
          </div>
          <div className="text-end">
            <div className="fw-bold" style={{ color: '#1e40af', fontSize: '1rem' }}>
              {job.package || '—'}
            </div>
            <div className="small" style={{ color: '#64748b' }}>
              {job.jobType || 'Full-time'}
            </div>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 mt-3">
          <span className="portal-badge portal-badge-neutral">
            Min CGPA: {job.minimumCGPA || job.minCGPA || '—'}
          </span>
          <span className="portal-badge portal-badge-neutral">
            Deadline: {job.applicationDeadline ? new Date(job.applicationDeadline).toLocaleDateString() : 'Open'}
          </span>
        </div>
      </div>

      <div className="mt-3 pt-3 d-flex justify-content-between align-items-center" style={{ borderTop: '1px solid #f1f5f9' }}>
        <StatusBadge status={job.status || 'open'} />
        <button className="btn btn-primary btn-sm px-3" onClick={onApply}>
          View & Apply
        </button>
      </div>
    </div>
  )
}
