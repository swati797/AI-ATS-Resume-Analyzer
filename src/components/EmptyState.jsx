import React from 'react'
import { IconFileText } from './PortalIcons'

export default function EmptyState({ title = 'Nothing here yet', message = '', action, icon = null }) {
  return (
    <div className="text-center py-4 px-3">
      <div
        className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center"
        style={{
          width: 48,
          height: 48,
          borderRadius: 12,
          background: '#f1f5f9',
          color: '#64748b',
        }}
      >
        {icon || <IconFileText size={22} />}
      </div>
      <h6 className="fw-bold mb-1" style={{ color: '#0f172a' }}>{title}</h6>
      {message && <p className="small text-muted mb-0">{message}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
