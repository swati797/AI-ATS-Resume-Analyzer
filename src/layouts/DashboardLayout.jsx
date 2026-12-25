import React, { useContext, useEffect, useMemo, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import '../styles/portal.css'
import Sidebar from '../components/Sidebar'
import AuthContext from '../context/AuthContext'
import {
  IconAward,
  IconBarChart,
  IconBell,
  IconBriefcase,
  IconBuilding,
  IconCalendar,
  IconDashboard,
  IconFileText,
  IconMenu,
  IconPlus,
  IconSearch,
  IconSparkles,
  IconUser,
  IconUsers,
} from '../components/PortalIcons'

function getInitials(name) {
  if (!name) return 'U'
  const parts = String(name).trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function DashboardLayout({ role = 'student' }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout, authFetch } = useContext(AuthContext)

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [unreadCount, setUnreadCount] = useState(0)

  const navConfig = useMemo(
    () => ({
      student: {
        label: 'Student Portal',
        homeTo: '/student',
        searchPlaceholder: 'Search jobs...',
        items: [
          { label: 'Dashboard', to: '/student', end: true, icon: <IconDashboard /> },
          { label: 'My Profile', to: '/student/profile', icon: <IconUser /> },
          { label: 'AI Resume Analyzer', to: '/student/resume-analyzer', icon: <IconSparkles /> },
          { label: 'Available Jobs', to: '/student/jobs', icon: <IconBriefcase /> },
          { label: 'My Applications', to: '/student/applications', icon: <IconFileText /> },
          { label: 'Interview Schedule', to: '/student/interviews', icon: <IconCalendar /> },
          { label: 'Notifications', to: '/student/notifications', icon: <IconBell /> },
          { label: 'Placement Result', to: '/student/placements', icon: <IconAward /> },
        ],
      },
      admin: {
        label: 'Administrator Portal',
        homeTo: '/admin',
        searchPlaceholder: 'Search students or jobs...',
        items: [
          { label: 'Dashboard', to: '/admin', end: true, icon: <IconDashboard /> },
          { label: 'Students', to: '/admin/students', icon: <IconUsers /> },
          { label: 'Companies', to: '/admin/companies', icon: <IconBuilding /> },
          { label: 'Jobs', to: '/admin/jobs', icon: <IconBriefcase /> },
          { label: 'Applications', to: '/admin/applications', icon: <IconFileText /> },
          { label: 'Interviews', to: '/admin/interviews', icon: <IconCalendar /> },
          { label: 'Placements', to: '/admin/placements', icon: <IconAward /> },
          { label: 'Reports', to: '/admin/reports', icon: <IconBarChart /> },
        ],
      },
      recruiter: {
        label: 'Recruiter Portal',
        homeTo: '/recruiter',
        searchPlaceholder: 'Search applicants or jobs...',
        items: [
          { label: 'Dashboard', to: '/recruiter', end: true, icon: <IconDashboard /> },
          { label: 'Post a Job', to: '/recruiter#post-job', icon: <IconPlus /> },
          { label: 'Manage Jobs', to: '/recruiter#jobs', icon: <IconBriefcase /> },
          { label: 'Applicants', to: '/recruiter#applicants', icon: <IconUsers /> },
          { label: 'Interviews', to: '/recruiter#interviews', icon: <IconCalendar /> },
          { label: 'Analytics', to: '/recruiter#analytics', icon: <IconBarChart /> },
        ],
      },
    }),
    []
  )

  const currentRole = navConfig[role] || navConfig.student

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname, location.hash])

  // Load unread notifications count
  useEffect(() => {
    let active = true
    const loadNotifications = async () => {
      if (!user?.id) return
      try {
        const res = await authFetch(`/api/notifications?userId=${user.id}`)
        if (!res.ok) return
        const data = await res.json()
        if (active && Array.isArray(data)) {
          setUnreadCount(data.filter((n) => !n.isRead).length)
        }
      } catch {
        // Ignore silent badge fetch error
      }
    }
    loadNotifications()
    return () => {
      active = false
    }
  }, [user?.id, location.pathname])

  const pageTitle = useMemo(() => {
    const path = location.pathname
    if (path === `/${role}`) {
      if (location.hash === '#jobs') return 'Manage Jobs'
      if (location.hash === '#applicants') return 'Applicants'
      if (location.hash === '#interviews') return 'Interviews'
      if (location.hash === '#analytics') return 'Recruitment Analytics'
      if (location.hash === '#post-job') return 'Post a New Job'
      return 'Dashboard Overview'
    }
    const segment = path.replace(`/${role}/`, '').replace(/-/g, ' ')
    return segment.replace(/\b\w/g, (c) => c.toUpperCase()) || 'Dashboard'
  }, [location.pathname, location.hash, role])

  const handleTopSearch = (e) => {
    e.preventDefault()
    const q = searchQuery.trim()
    if (!q) return
    if (role === 'student') {
      navigate(`/student/jobs?q=${encodeURIComponent(q)}`)
    } else if (role === 'admin') {
      navigate(`/admin/students?q=${encodeURIComponent(q)}`)
    } else if (role === 'recruiter') {
      navigate(`/recruiter#applicants`)
    }
  }

  const notificationLink =
    role === 'student'
      ? '/student/notifications'
      : role === 'admin'
        ? '/admin/applications'
        : '/recruiter#applicants'

  return (
    <div className="portal-shell">
      {/* Desktop Sidebar */}
      <aside className="portal-sidebar-desktop" aria-label="Portal navigation">
        <Sidebar
          items={currentRole.items}
          roleLabel={currentRole.label}
          homeTo={currentRole.homeTo}
          onLogout={logout}
        />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <>
          <div
            className="portal-mobile-backdrop"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="portal-mobile-drawer" aria-label="Mobile navigation">
            <Sidebar
              items={currentRole.items}
              roleLabel={currentRole.label}
              homeTo={currentRole.homeTo}
              onLogout={logout}
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </aside>
        </>
      )}

      {/* Main Column */}
      <div className="portal-main-wrap">
        <header className="portal-topbar">
          <div className="portal-topbar-left">
            <button
              type="button"
              className="portal-menu-trigger"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <IconMenu size={20} />
            </button>
            <div className="min-w-0">
              <div className="portal-breadcrumb">{currentRole.label}</div>
              <h1 className="portal-page-heading">{pageTitle}</h1>
            </div>
          </div>

          <div className="portal-topbar-right">
            <form className="portal-search-box" onSubmit={handleTopSearch}>
              <span className="portal-search-icon">
                <IconSearch size={15} />
              </span>
              <input
                type="search"
                className="portal-search-input"
                placeholder={currentRole.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label={currentRole.searchPlaceholder}
              />
            </form>

            <Link
              to={notificationLink}
              className="portal-icon-btn"
              title={role === 'student' ? 'Notifications' : 'Recent Activity'}
              aria-label="Notifications"
            >
              <IconBell size={18} />
              {unreadCount > 0 && (
                <span className="portal-notif-dot">{unreadCount > 9 ? '9+' : unreadCount}</span>
              )}
            </Link>

            <div className="portal-user-chip">
              <div className="portal-avatar" aria-hidden="true">
                {getInitials(user?.name)}
              </div>
              <div className="portal-user-info-text">
                <div className="portal-user-name">{user?.name || 'User'}</div>
                <div className="portal-user-role">
                  {role === 'admin' ? 'Administrator' : role}
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="portal-content">
          <Outlet context={{ globalSearch: searchQuery }} />
        </main>
      </div>
    </div>
  )
}
