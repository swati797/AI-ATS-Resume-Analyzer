import React, { useContext, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import StatCard from '../components/StatCard'
import SimpleChart from '../components/SimpleChart'
import EmptyState from '../components/EmptyState'
import AuthContext from '../context/AuthContext'
import {
  IconArrowRight,
  IconAward,
  IconBriefcase,
  IconBuilding,
  IconCalendar,
  IconClock,
  IconFileText,
  IconTrendingUp,
  IconUsers,
} from '../components/PortalIcons'

export default function AdminDashboard() {
  const { user, authFetch } = useContext(AuthContext)

  const [loading, setLoading] = useState(true)
  const [students, setStudents] = useState([])
  const [companies, setCompanies] = useState([])
  const [jobs, setJobs] = useState([])
  const [applications, setApplications] = useState([])
  const [interviews, setInterviews] = useState([])
  const [placements, setPlacements] = useState([])

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      try {
        const [sres, cres, jres, ares, ires, pres] = await Promise.all([
          authFetch('/api/students'),
          authFetch('/api/companies'),
          authFetch('/api/jobs'),
          authFetch('/api/applications'),
          authFetch('/api/interviews'),
          authFetch('/api/placements'),
        ])

        const [sdata, cdata, jdata, adata, idata, pdata] = await Promise.all([
          sres.ok ? sres.json() : [],
          cres.ok ? cres.json() : [],
          jres.ok ? jres.json() : [],
          ares.ok ? ares.json() : [],
          ires.ok ? ires.json() : [],
          pres.ok ? pres.json() : [],
        ])

        if (!active) return
        setStudents(Array.isArray(sdata) ? sdata : [])
        setCompanies(Array.isArray(cdata) ? cdata : [])
        setJobs(Array.isArray(jdata) ? jdata : [])
        setApplications(Array.isArray(adata) ? adata : [])
        setInterviews(Array.isArray(idata) ? idata : [])
        setPlacements(Array.isArray(pdata) ? pdata : [])
      } catch (err) {
        console.error('Admin dashboard load error:', err)
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [])

  const activeJobsCount = useMemo(
    () => jobs.filter((j) => (j.status || 'open').toLowerCase() === 'open').length,
    [jobs]
  )

  const shortlistedCount = useMemo(
    () => applications.filter((a) => a.status === 'Shortlisted').length,
    [applications]
  )

  const pendingApprovals = useMemo(
    () => companies.filter((c) => c.approvalStatus === false).length,
    [companies]
  )

  const placementPercentage = useMemo(() => {
    if (!students.length) return 0
    return Math.round((placements.length / students.length) * 1000) / 10
  }, [students.length, placements.length])

  // Placements by year chart
  const placementsByYearChart = useMemo(() => {
    const byYear = {}
    placements.forEach((p) => {
      if (!p.placementDate) return
      const y = new Date(p.placementDate).getFullYear()
      if (!Number.isNaN(y)) byYear[y] = (byYear[y] || 0) + 1
    })
    const labels = Object.keys(byYear).sort()
    return {
      labels,
      values: labels.map((l) => byYear[l]),
      label: 'Placements',
    }
  }, [placements])

  // Application pipeline chart
  const applicationTrendChart = useMemo(() => {
    const statuses = ['Applied', 'Under Review', 'Shortlisted', 'Selected', 'Rejected']
    return {
      labels: statuses,
      values: statuses.map((s) => applications.filter((a) => (a.status || 'Applied') === s).length),
      label: 'Applications',
    }
  }, [applications])

  // Department/branch-wise student & placement distribution
  const departmentChart = useMemo(() => {
    const branchCounts = {}
    placements.forEach((p) => {
      const b = p.studentId?.branch || 'Unspecified'
      branchCounts[b] = (branchCounts[b] || 0) + 1
    })
    if (Object.keys(branchCounts).length === 0) {
      students.forEach((s) => {
        const b = s.branch || 'Unspecified'
        branchCounts[b] = (branchCounts[b] || 0) + 1
      })
      const labels = Object.keys(branchCounts)
      return {
        labels,
        values: labels.map((l) => branchCounts[l]),
        label: 'Students by Branch',
      }
    }
    const labels = Object.keys(branchCounts)
    return {
      labels,
      values: labels.map((l) => branchCounts[l]),
      label: 'Placements by Branch',
    }
  }, [placements, students])

  // Recent Activity derived strictly from real records
  const recentActivity = useMemo(() => {
    const feed = []

    students.forEach((s) => {
      feed.push({
        id: `stu-${s._id}`,
        title: `Student registered: ${s.userId?.name || s.enrollmentNumber || 'Student'}`,
        meta: [s.course, s.branch].filter(Boolean).join(' • ') || 'Student Profile',
        date: s.createdAt,
      })
    })
    companies.forEach((c) => {
      feed.push({
        id: `comp-${c._id}`,
        title: `Company added: ${c.companyName}`,
        meta: [c.industry, c.location].filter(Boolean).join(' • ') || 'Partner Company',
        date: c.createdAt,
      })
    })
    jobs.forEach((j) => {
      feed.push({
        id: `job-${j._id}`,
        title: `Job posted: ${j.jobTitle}`,
        meta: j.companyId?.companyName || 'Campus Drive',
        date: j.createdAt,
      })
    })
    applications.forEach((a) => {
      feed.push({
        id: `app-${a._id}`,
        title: `Application ${a.status || 'Applied'}: ${a.jobId?.jobTitle || 'Job'}`,
        meta: a.studentId?.enrollmentNumber || 'Candidate',
        date: a.applicationDate || a.createdAt,
      })
    })
    placements.forEach((p) => {
      feed.push({
        id: `plc-${p._id}`,
        title: `Placement recorded: ${p.companyId?.companyName || 'Company'}`,
        meta: `${p.jobId?.jobTitle || 'Role'} ${p.package ? `• ${p.package}` : ''}`,
        date: p.placementDate || p.createdAt,
      })
    })

    return feed
      .filter((item) => item.date)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 6)
  }, [students, companies, jobs, applications, placements])

  const statItems = [
    {
      title: 'Total Students',
      value: loading ? '—' : students.length,
      variant: 'indigo',
      icon: <IconUsers size={19} />,
      hint: 'Registered on portal',
    },
    {
      title: 'Registered Companies',
      value: loading ? '—' : companies.length,
      variant: 'blue',
      icon: <IconBuilding size={19} />,
      hint: pendingApprovals ? `${pendingApprovals} pending review` : 'Recruiting partners',
    },
    {
      title: 'Total Jobs',
      value: loading ? '—' : jobs.length,
      variant: 'indigo',
      icon: <IconBriefcase size={19} />,
      hint: `${activeJobsCount} currently open`,
    },
    {
      title: 'Total Applications',
      value: loading ? '—' : applications.length,
      variant: 'amber',
      icon: <IconFileText size={19} />,
      hint: `${shortlistedCount} shortlisted`,
    },
    {
      title: 'Students Placed',
      value: loading ? '—' : placements.length,
      variant: 'emerald',
      icon: <IconAward size={19} />,
      hint: 'Confirmed placement records',
    },
    {
      title: 'Placement Rate',
      value: loading ? '—' : `${placementPercentage}%`,
      variant: 'emerald',
      icon: <IconTrendingUp size={19} />,
      hint: 'Placed vs total students',
    },
  ]

  const managementModules = [
    {
      title: 'Student Management',
      desc: 'Browse registered students, search cohorts, and maintain records.',
      count: `${students.length} students`,
      to: '/admin/students',
      icon: <IconUsers size={18} />,
    },
    {
      title: 'Company Management',
      desc: 'Approve partner recruiters, review industries, and manage profiles.',
      count: `${companies.length} companies`,
      to: '/admin/companies',
      icon: <IconBuilding size={18} />,
    },
    {
      title: 'Job Management',
      desc: 'Monitor active campus drives, toggle job status, and oversee openings.',
      count: `${activeJobsCount} open jobs`,
      to: '/admin/jobs',
      icon: <IconBriefcase size={18} />,
    },
    {
      title: 'Applications',
      desc: 'Track student submissions and update shortlisting outcomes.',
      count: `${applications.length} applications`,
      to: '/admin/applications',
      icon: <IconFileText size={18} />,
    },
    {
      title: 'Interview Management',
      desc: 'Oversee scheduled interview rounds and manage cancellations.',
      count: `${interviews.length} interviews`,
      to: '/admin/interviews',
      icon: <IconCalendar size={18} />,
    },
    {
      title: 'Placement Records',
      desc: 'Review verified offers, packages, and final placement outcomes.',
      count: `${placements.length} placed`,
      to: '/admin/placements',
      icon: <IconAward size={18} />,
    },
  ]

  return (
    <div>
      {/* Welcome Banner */}
      <section className="portal-hero-banner">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <span className="portal-hero-kicker">
              <IconAward size={13} />
              <span>University Placement Administration</span>
            </span>
            <h2 className="portal-hero-title">
              Welcome, {user?.name || 'Administrator'}
            </h2>
            <p className="portal-hero-desc">
              Centralized oversight of campus recruitment drives, company approvals, student applications, interview schedules, and placement outcomes.
            </p>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <Link to="/admin/students" className="btn btn-primary">
              Manage Students
            </Link>
            <Link to="/admin/reports" className="btn btn-outline-primary">
              View Reports
            </Link>
          </div>
        </div>
      </section>

      {/* Statistics Cards */}
      <div className="row g-3 mb-4">
        {statItems.map((s) => (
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

      {/* Quick Actions */}
      <div className="portal-card mb-4">
        <div className="portal-card-header">
          <div>
            <h3 className="portal-card-title">Quick Actions</h3>
            <p className="portal-card-subtitle">Direct access to administrative workflows</p>
          </div>
        </div>
        <div className="portal-action-grid">
          <Link to="/admin/students" className="portal-action-tile">
            <span className="portal-action-icon"><IconUsers size={18} /></span>
            <span>Add / Manage Students</span>
          </Link>
          <Link to="/admin/companies" className="portal-action-tile">
            <span className="portal-action-icon"><IconBuilding size={18} /></span>
            <span>Add / Approve Company</span>
          </Link>
          <Link to="/admin/jobs" className="portal-action-tile">
            <span className="portal-action-icon"><IconBriefcase size={18} /></span>
            <span>Manage Jobs</span>
          </Link>
          <Link to="/admin/applications" className="portal-action-tile">
            <span className="portal-action-icon"><IconFileText size={18} /></span>
            <span>View Applications</span>
          </Link>
          <Link to="/admin/placements" className="portal-action-tile">
            <span className="portal-action-icon"><IconAward size={18} /></span>
            <span>Placement Records</span>
          </Link>
        </div>
      </div>

      {/* Admin Analytics Charts */}
      <div className="row g-4 mb-4">
        <div className="col-12 col-lg-4">
          <div className="portal-card h-100">
            <div className="portal-card-header">
              <div>
                <h3 className="portal-card-title">Placements by Year</h3>
                <p className="portal-card-subtitle">Historical placement performance</p>
              </div>
            </div>
            {placementsByYearChart.labels.length > 0 ? (
              <SimpleChart data={placementsByYearChart} type="bar" height={240} />
            ) : (
              <EmptyState title="No placement history yet" message="Yearly trends appear as placement records are added." />
            )}
          </div>
        </div>

        <div className="col-12 col-lg-4">
          <div className="portal-card h-100">
            <div className="portal-card-header">
              <div>
                <h3 className="portal-card-title">Application Pipeline</h3>
                <p className="portal-card-subtitle">Recruitment activity by stage</p>
              </div>
            </div>
            {applications.length > 0 ? (
              <SimpleChart data={applicationTrendChart} type="doughnut" height={240} />
            ) : (
              <EmptyState title="No applications yet" message="Application status breakdown will appear here." />
            )}
          </div>
        </div>

        <div className="col-12 col-lg-4">
          <div className="portal-card h-100">
            <div className="portal-card-header">
              <div>
                <h3 className="portal-card-title">Department Overview</h3>
                <p className="portal-card-subtitle">{departmentChart.label}</p>
              </div>
            </div>
            {departmentChart.labels.length > 0 ? (
              <SimpleChart data={departmentChart} type="bar" height={240} />
            ) : (
              <EmptyState title="No department data yet" message="Branch distribution appears once student or placement data exists." />
            )}
          </div>
        </div>
      </div>

      {/* Management Overview + Recent Activity */}
      <div className="row g-4">
        <div className="col-12 col-xl-8">
          <div className="portal-card h-100">
            <div className="portal-card-header">
              <div>
                <h3 className="portal-card-title">Management Overview</h3>
                <p className="portal-card-subtitle">Navigate to core placement administration modules</p>
              </div>
            </div>

            <div className="row g-3">
              {managementModules.map((mod) => (
                <div className="col-12 col-md-6" key={mod.title}>
                  <Link
                    to={mod.to}
                    className="d-flex flex-column justify-content-between p-3 rounded-3 text-decoration-none h-100"
                    style={{
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      color: '#0f172a',
                      transition: 'all 0.18s ease',
                    }}
                  >
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <div className="d-flex align-items-center gap-2">
                        <span className="portal-action-icon">{mod.icon}</span>
                        <span className="fw-bold" style={{ fontSize: '0.94rem' }}>{mod.title}</span>
                      </div>
                      <span className="portal-badge portal-badge-info">{mod.count}</span>
                    </div>
                    <p className="small text-muted mb-2">{mod.desc}</p>
                    <div className="small fw-semibold d-inline-flex align-items-center gap-1" style={{ color: '#4338ca' }}>
                      <span>Open module</span>
                      <IconArrowRight size={14} />
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-4">
          <div className="portal-card h-100">
            <div className="portal-card-header">
              <div>
                <h3 className="portal-card-title">Recent Activity</h3>
                <p className="portal-card-subtitle">Latest registrations, jobs & placements</p>
              </div>
            </div>

            {recentActivity.length === 0 ? (
              <EmptyState
                icon={<IconClock size={22} />}
                title="No recent activity"
                message="New student registrations, company approvals, and placements will show here."
              />
            ) : (
              <div className="portal-feed">
                {recentActivity.map((item) => (
                  <div key={item.id} className="portal-feed-item">
                    <div className="portal-feed-dot">
                      <IconClock size={15} />
                    </div>
                    <div className="min-w-0 flex-fill">
                      <div className="portal-feed-title">{item.title}</div>
                      <div className="portal-feed-meta">{item.meta}</div>
                      <div className="portal-feed-meta">
                        {new Date(item.date).toLocaleDateString()}
                      </div>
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
