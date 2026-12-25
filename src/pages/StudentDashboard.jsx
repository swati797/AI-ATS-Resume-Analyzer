import React, { useContext, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import StatCard from '../components/StatCard'
import SimpleChart from '../components/SimpleChart'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import AuthContext from '../context/AuthContext'
import {
  IconArrowRight,
  IconAward,
  IconBell,
  IconBriefcase,
  IconCalendar,
  IconCheckCircle,
  IconClock,
  IconFileText,
  IconSparkles,
  IconUser,
} from '../components/PortalIcons'

const PROFILE_FIELDS = [
  'enrollmentNumber',
  'course',
  'branch',
  'year',
  'cgpa',
  'phone',
  'skills',
]

export default function StudentDashboard() {
  const { user, authFetch } = useContext(AuthContext)

  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [jobs, setJobs] = useState([])
  const [applications, setApplications] = useState([])
  const [interviews, setInterviews] = useState([])
  const [placements, setPlacements] = useState([])
  const [notifications, setNotifications] = useState([])

  useEffect(() => {
    let active = true

    const loadDashboard = async () => {
      setLoading(true)
      try {
        // Load profile & open jobs first
        const [profRes, jobsRes] = await Promise.all([
          authFetch('/api/students/me/profile'),
          authFetch('/api/jobs'),
        ])

        const profData = profRes.ok ? await profRes.json() : null
        const jobsData = jobsRes.ok ? await jobsRes.json() : []

        if (!active) return
        setProfile(profData)
        setJobs(Array.isArray(jobsData) ? jobsData : [])

        const studentId = profData?._id
        const requests = []

        if (studentId) {
          requests.push(
            authFetch(`/api/applications?studentId=${studentId}`),
            authFetch(`/api/interviews?studentId=${studentId}`),
            authFetch(`/api/placements?studentId=${studentId}`)
          )
        } else {
          requests.push(
            Promise.resolve(null),
            Promise.resolve(null),
            Promise.resolve(null)
          )
        }

        if (user?.id) {
          requests.push(authFetch(`/api/notifications?userId=${user.id}`))
        } else {
          requests.push(Promise.resolve(null))
        }

        const [appRes, intRes, placRes, notifRes] = await Promise.all(requests)

        const [appData, intData, placData, notifData] = await Promise.all([
          appRes && appRes.ok ? appRes.json() : [],
          intRes && intRes.ok ? intRes.json() : [],
          placRes && placRes.ok ? placRes.json() : [],
          notifRes && notifRes.ok ? notifRes.json() : [],
        ])

        if (!active) return
        setApplications(Array.isArray(appData) ? appData : [])
        setInterviews(Array.isArray(intData) ? intData : [])
        setPlacements(Array.isArray(placData) ? placData : [])
        setNotifications(Array.isArray(notifData) ? notifData : [])
      } catch (err) {
        console.error('Student dashboard load error:', err)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadDashboard()
    return () => {
      active = false
    }
  }, [user?.id])

  const completion = useMemo(() => {
    if (!profile) return 0
    const filled = PROFILE_FIELDS.filter((f) => {
      const val = profile[f]
      if (Array.isArray(val)) return val.filter(Boolean).length > 0
      return val !== undefined && val !== null && String(val).trim().length > 0
    }).length
    return Math.round((filled / PROFILE_FIELDS.length) * 100)
  }, [profile])

  const openJobsCount = useMemo(
    () => jobs.filter((j) => !j.status || j.status.toLowerCase() === 'open').length,
    [jobs]
  )

  const shortlistedCount = useMemo(
    () => applications.filter((a) => (a.status || '').toLowerCase() === 'shortlisted').length,
    [applications]
  )

  const scheduledInterviews = useMemo(
    () => interviews.filter((i) => (i.status || '').toLowerCase() !== 'cancelled'),
    [interviews]
  )

  const placementStatus = placements.length > 0 ? 'Placed' : 'Not Placed'

  const chartData = useMemo(() => {
    const counts = new Map()
    applications.forEach((a) => {
      const dt = a.applicationDate ? new Date(a.applicationDate) : null
      if (!dt || Number.isNaN(dt.getTime())) return
      const key = dt.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
      counts.set(key, (counts.get(key) || 0) + 1)
    })
    return {
      labels: Array.from(counts.keys()),
      values: Array.from(counts.values()),
      label: 'Applications Submitted',
    }
  }, [applications])

  const recentActivity = useMemo(() => {
    if (notifications.length > 0) {
      return [...notifications]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5)
        .map((n) => ({
          id: n._id,
          title: n.title,
          detail: n.message,
          date: n.createdAt,
        }))
    }

    const items = []
    applications.forEach((a) => {
      items.push({
        id: `app-${a._id}`,
        title: `Applied for ${a.jobId?.jobTitle || 'Job Opportunity'}`,
        detail: `Current status: ${a.status}`,
        date: a.applicationDate || a.createdAt,
      })
    })
    interviews.forEach((it) => {
      items.push({
        id: `int-${it._id}`,
        title: `Interview ${it.status || 'Scheduled'} — ${it.jobId?.jobTitle || 'Role'}`,
        detail: `${it.companyId?.companyName || 'Company'} (${it.mode || 'Online'})`,
        date: it.interviewDate || it.createdAt,
      })
    })
    return items
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
      .slice(0, 5)
  }, [notifications, applications, interviews])

  const stats = [
    {
      title: 'Profile Completion',
      value: loading ? '—' : `${completion}%`,
      variant: completion >= 80 ? 'emerald' : 'indigo',
      icon: <IconUser size={19} />,
      hint: completion === 100 ? 'Profile complete' : 'Keep details updated',
    },
    {
      title: 'Available Jobs',
      value: loading ? '—' : openJobsCount,
      variant: 'blue',
      icon: <IconBriefcase size={19} />,
      hint: 'Open campus drives',
    },
    {
      title: 'Applications Submitted',
      value: loading ? '—' : applications.length,
      variant: 'indigo',
      icon: <IconFileText size={19} />,
      hint: 'Total jobs applied',
    },
    {
      title: 'Shortlisted',
      value: loading ? '—' : shortlistedCount,
      variant: 'amber',
      icon: <IconCheckCircle size={19} />,
      hint: 'Moved to next stage',
    },
    {
      title: 'Interviews Scheduled',
      value: loading ? '—' : scheduledInterviews.length,
      variant: 'blue',
      icon: <IconCalendar size={19} />,
      hint: 'Active interview rounds',
    },
    {
      title: 'Placement Status',
      value: loading ? '—' : placementStatus,
      variant: placements.length > 0 ? 'emerald' : 'slate',
      icon: <IconAward size={19} />,
      hint:
        placements.length > 0
          ? placements[0]?.companyId?.companyName || 'Offer received'
          : 'Actively interviewing',
    },
  ]

  return (
    <div>
      {/* Welcome Banner */}
      <section className="portal-hero-banner">
        <div className="row align-items-center g-4">
          <div className="col-12 col-lg-8">
            <span className="portal-hero-kicker">
              <IconSparkles size={13} />
              <span>Student Career Hub</span>
            </span>
            <h2 className="portal-hero-title">
              Welcome back, {user?.name || 'Student'}
            </h2>
            <p className="portal-hero-desc mb-3">
              Track your campus placement journey, monitor application stages, prepare for upcoming interviews, and optimize your resume with AI.
            </p>

            <div className="row align-items-center g-3" style={{ maxWidth: 520 }}>
              <div className="col-12 col-sm-7">
                <div className="d-flex justify-content-between small fw-semibold mb-1">
                  <span style={{ color: '#334155' }}>Profile Readiness</span>
                  <span style={{ color: '#4338ca' }}>{completion}%</span>
                </div>
                <div className="portal-progress-track">
                  <div
                    className="portal-progress-fill"
                    style={{ width: `${completion}%` }}
                  />
                </div>
              </div>
              <div className="col-12 col-sm-5">
                <Link
                  to="/student/profile"
                  className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                >
                  <span>{completion < 100 ? 'Complete Profile' : 'View Profile'}</span>
                  <IconArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-4 d-none d-lg-flex justify-content-end">
            <img
              src="/hero-illustration.svg"
              alt="Campus placement overview"
              style={{ maxWidth: 230, height: 'auto', opacity: 0.94 }}
            />
          </div>
        </div>
      </section>

      {/* Statistics Cards */}
      <div className="row g-3 mb-4">
        {stats.map((s) => (
          <div className="col-12 col-sm-6 col-xl-4" key={s.title}>
            <StatCard
              title={s.title}
              value={s.value}
              variant={s.variant}
              icon={s.icon}
              hint={s.hint}
            />
          </div>
        ))}
      </div>

      {/* Analytics + Quick Actions */}
      <div className="row g-4 mb-4">
        <div className="col-12 col-lg-7">
          <div className="portal-card h-100">
            <div className="portal-card-header">
              <div>
                <h3 className="portal-card-title">Applications Trend</h3>
                <p className="portal-card-subtitle">
                  Monthly overview of your submitted job applications
                </p>
              </div>
              <Link to="/student/applications" className="small fw-semibold text-decoration-none">
                View all →
              </Link>
            </div>

            {chartData.labels.length > 0 ? (
              <SimpleChart data={chartData} type="bar" height={240} />
            ) : (
              <EmptyState
                title="No application trend data yet"
                message="Your monthly application activity will appear here once you apply to jobs."
                action={
                  <Link to="/student/jobs" className="btn btn-primary btn-sm">
                    Browse Open Jobs
                  </Link>
                }
              />
            )}
          </div>
        </div>

        <div className="col-12 col-lg-5">
          <div className="portal-card h-100 d-flex flex-column justify-content-between">
            <div>
              <div className="portal-card-header">
                <div>
                  <h3 className="portal-card-title">Quick Actions</h3>
                  <p className="portal-card-subtitle">
                    Jump directly to key placement tools
                  </p>
                </div>
              </div>

              <div className="portal-action-grid">
                <Link to="/student/jobs" className="portal-action-tile">
                  <span className="portal-action-icon">
                    <IconBriefcase size={18} />
                  </span>
                  <span>Browse Jobs</span>
                </Link>
                <Link to="/student/profile" className="portal-action-tile">
                  <span className="portal-action-icon">
                    <IconUser size={18} />
                  </span>
                  <span>Complete My Profile</span>
                </Link>
                <Link to="/student/applications" className="portal-action-tile">
                  <span className="portal-action-icon">
                    <IconFileText size={18} />
                  </span>
                  <span>View Applications</span>
                </Link>
                <Link to="/student/resume-analyzer" className="portal-action-tile">
                  <span className="portal-action-icon">
                    <IconSparkles size={18} />
                  </span>
                  <span>Resume Analyzer</span>
                </Link>
              </div>
            </div>

            {profile && (
              <div
                className="mt-4 p-3 rounded-3 d-flex justify-content-between align-items-center"
                style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}
              >
                <div>
                  <div className="small fw-semibold" style={{ color: '#0f172a' }}>
                    {profile.course || 'Course'} {profile.branch ? `• ${profile.branch}` : ''}
                  </div>
                  <div className="small text-muted">
                    CGPA: {profile.cgpa ?? '—'} • Backlogs: {profile.backlogs ?? 0}
                  </div>
                </div>
                <StatusBadge status={placementStatus} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Upcoming Interviews & Recent Activity */}
      <div className="row g-4">
        <div className="col-12 col-lg-6">
          <div className="portal-card h-100">
            <div className="portal-card-header">
              <div>
                <h3 className="portal-card-title">Upcoming Interviews</h3>
                <p className="portal-card-subtitle">
                  Your scheduled recruitment sessions
                </p>
              </div>
              <Link to="/student/interviews" className="small fw-semibold text-decoration-none">
                Full schedule →
              </Link>
            </div>

            {scheduledInterviews.length === 0 ? (
              <EmptyState
                icon={<IconCalendar size={22} />}
                title="No interviews scheduled"
                message="When recruiters schedule an interview, details and meeting links appear here."
              />
            ) : (
              <div className="portal-feed">
                {scheduledInterviews.slice(0, 4).map((it) => (
                  <div key={it._id} className="portal-feed-item justify-content-between">
                    <div className="d-flex align-items-start gap-3">
                      <div className="portal-feed-dot">
                        <IconCalendar size={16} />
                      </div>
                      <div>
                        <div className="portal-feed-title">
                          {it.jobId?.jobTitle || 'Interview Session'}
                        </div>
                        <div className="portal-feed-meta">
                          {it.companyId?.companyName || 'Company'} •{' '}
                          {it.interviewDate
                            ? new Date(it.interviewDate).toLocaleDateString()
                            : 'Date TBD'}{' '}
                          {it.interviewTime ? `at ${it.interviewTime}` : ''}
                        </div>
                        <div className="portal-feed-meta">
                          Mode: {it.mode || 'Online'}
                          {it.location ? ` (${it.location})` : ''}
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={it.status || 'Scheduled'} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-12 col-lg-6">
          <div className="portal-card h-100">
            <div className="portal-card-header">
              <div>
                <h3 className="portal-card-title">Recent Activity</h3>
                <p className="portal-card-subtitle">
                  Latest updates across applications and alerts
                </p>
              </div>
              <Link to="/student/notifications" className="small fw-semibold text-decoration-none">
                All alerts →
              </Link>
            </div>

            {recentActivity.length === 0 ? (
              <EmptyState
                icon={<IconBell size={22} />}
                title="No recent activity"
                message="Your application updates, shortlist alerts, and notifications will show here."
              />
            ) : (
              <div className="portal-feed">
                {recentActivity.map((act) => (
                  <div key={act.id} className="portal-feed-item">
                    <div className="portal-feed-dot">
                      <IconClock size={16} />
                    </div>
                    <div className="min-w-0 flex-fill">
                      <div className="portal-feed-title">{act.title}</div>
                      <div className="portal-feed-meta">{act.detail}</div>
                      {act.date && (
                        <div className="portal-feed-meta">
                          {new Date(act.date).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
