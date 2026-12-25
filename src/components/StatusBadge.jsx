import React from 'react'

export default function StatusBadge({ status }) {
  const s = (status || '').toLowerCase()

  let cls = 'portal-badge-neutral'
  if (
    s.includes('select') ||
    s.includes('open') ||
    s.includes('active') ||
    s.includes('confirm') ||
    s.includes('approv') ||
    s.includes('complet') ||
    s === 'placed'
  ) {
    cls = 'portal-badge-success'
  } else if (
    s.includes('short') ||
    s.includes('sched') ||
    s.includes('appli')
  ) {
    cls = 'portal-badge-info'
  } else if (
    s.includes('pend') ||
    s.includes('under') ||
    s.includes('review')
  ) {
    cls = 'portal-badge-warning'
  } else if (
    s.includes('rej') ||
    s.includes('clos') ||
    s.includes('cancel')
  ) {
    cls = 'portal-badge-danger'
  }

  return (
    <span className={`portal-badge ${cls}`}>
      <span className="portal-badge-dot" aria-hidden="true" />
      <span>{status || 'Unknown'}</span>
    </span>
  )
}
