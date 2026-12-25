import React from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { IconGraduationCap, IconLogOut } from './PortalIcons'

export default function Sidebar({
  items = [],
  roleLabel = 'Portal',
  homeTo = '/',
  onLogout,
  onNavigate,
}) {
  const location = useLocation()

  return (
    <div className="portal-sidebar-inner">
      <Link to={homeTo} className="portal-brand" onClick={onNavigate}>
        <div className="portal-brand-mark">
          <IconGraduationCap size={20} />
        </div>
        <div>
          <div className="portal-brand-title">Placement Portal</div>
          <div className="portal-brand-sub">{roleLabel}</div>
        </div>
      </Link>

      <div className="portal-nav-section-label">Navigation</div>

      <ul className="portal-nav-list">
        {items.map((item) => {
          const isHashItem = item.to.includes('#')
          if (isHashItem) {
            const [basePath, hashPart] = item.to.split('#')
            const isHashActive =
              location.pathname === basePath && location.hash === `#${hashPart}`
            return (
              <li key={item.label}>
                <Link
                  to={item.to}
                  onClick={onNavigate}
                  className={`portal-nav-link ${isHashActive ? 'is-active' : ''}`}
                >
                  {item.icon && <span className="portal-nav-icon">{item.icon}</span>}
                  <span>{item.label}</span>
                </Link>
              </li>
            )
          }

          return (
            <li key={item.label}>
              <NavLink
                to={item.to}
                end={Boolean(item.end)}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `portal-nav-link ${isActive && !location.hash ? 'is-active' : ''}`
                }
              >
                {item.icon && <span className="portal-nav-icon">{item.icon}</span>}
                <span>{item.label}</span>
              </NavLink>
            </li>
          )
        })}
      </ul>

      <div className="portal-sidebar-footer">
        <button
          type="button"
          className="portal-logout-btn"
          onClick={() => {
            if (onNavigate) onNavigate()
            if (onLogout) onLogout()
          }}
        >
          <IconLogOut size={18} />
          <span>Logout</span>
        </button>
      </div>
    </div>
  )
}
