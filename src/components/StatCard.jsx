import React from 'react'

export default function StatCard({
  title,
  value,
  variant = 'indigo',
  icon = null,
  hint = '',
}) {
  const accentMap = {
    primary: 'indigo',
    indigo: 'indigo',
    blue: 'blue',
    info: 'blue',
    success: 'emerald',
    emerald: 'emerald',
    warning: 'amber',
    amber: 'amber',
    danger: 'rose',
    rose: 'rose',
    secondary: 'slate',
    slate: 'slate',
  }

  const accent = accentMap[variant] || 'indigo'

  return (
    <div className="portal-stat-card">
      <div className="portal-stat-top">
        <span className="portal-stat-label">{title}</span>
        {icon && (
          <div className={`portal-stat-icon accent-${accent}`}>
            {icon}
          </div>
        )}
      </div>
      <div>
        <div className="portal-stat-value">{value}</div>
        {hint && <div className="portal-stat-hint">{hint}</div>}
      </div>
    </div>
  )
}
