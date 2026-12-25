import React, { useContext, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import StatCard from '../components/StatCard'
import SimpleChart from '../components/SimpleChart'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import AuthContext from '../context/AuthContext'
import {
  IconBarChart,
  IconBriefcase,
  IconCalendar,
  IconCheckCircle,
  IconPlus,
  IconSearch,
  IconUsers,
} from '../components/PortalIcons'

const INITIAL_JOB_FORM = {
  companyId: '',
  jobTitle: '',
  description: '',
  requiredSkills: '',
  minimumCGPA: '0',
  maximumBacklogs: '0',
  salary: '',
  location: '',
  jobType: 'Full-Time',
  applicationDeadline: '',
  status: 'open',
}

const INITIAL_INTERVIEW_FORM = {
  studentId: '',
  companyId: '',
  jobId: '',
  interviewDate: '',
  interviewTime: '',
  mode: 'Online',
  location: '',
  meetingLink: '',
}

export default function RecruiterDashboard() {
  const { user, authFetch } = useContext(AuthContext)
  const location = useLocation()

  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')

  const [jobs, setJobs] = useState([])
  const [applications, setApplications] = useState([])
  const [interviews, setInterviews] = useState([])
  const [companies, setCompanies] = useState([])

  // Filters
  const [jobSearch, setJobSearch] = useState('')
  const [jobStatusFilter, setJobStatusFilter] = useState('all')
  const [applicantSearch, setApplicantSearch] = useState('')
  const [selectedJobFilter, setSelectedJobFilter] = useState('all')

  // Modals
  const [jobModalOpen, setJobModalOpen] = useState(false)
  const [editingJobId, setEditingJobId] = useState(null)
  const [jobForm, setJobForm] = useState(INITIAL_JOB_FORM)
  const [submittingJob, setSubmittingJob] = useState(false)

  const [interviewModalOpen, setInterviewModalOpen] = useState(false)
  const [interviewForm, setInterviewForm] = useState(INITIAL_INTERVIEW_FORM)
  const [submittingInterview, setSubmittingInterview] = useState(false)

  const [candidateModal, setCandidateModal] = useState(null)
  const [candidateLoading, setCandidateLoading] = useState(false)

  const loadData = async () => {
    setLoading(true)
    setError('')
    try {
      const [jRes, aRes, iRes, cRes] = await Promise.all([
        authFetch('/api/jobs'),
        authFetch('/api/applications'),
        authFetch('/api/interviews'),
        authFetch('/api/companies'),
      ])
      const [jData, aData, iData, cData] = await Promise.all([
        jRes.ok ? jRes.json() : [],
        aRes.ok ? aRes.json() : [],
        iRes.ok ? iRes.json() : [],
        cRes.ok ? cRes.json() : [],
      ])

      const jobsList = Array.isArray(jData) ? jData : []
      const appsList = Array.isArray(aData) ? aData : []
      const intsList = Array.isArray(iData) ? iData : []
      const compList = Array.isArray(cData) ? cData : []

      setJobs(jobsList)
      setApplications(appsList)
      setInterviews(intsList)
      setCompanies(compList)
    } catch (err) {
      console.error('Recruiter dashboard load error:', err)
      setError('Unable to load recruitment data from the server.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Handle sidebar hash actions
  useEffect(() => {
    if (!location.hash) return
    if (location.hash === '#post-job') {
      openCreateJobModal()
      return
    }
    const targetId = location.hash.replace('#', '')
    const el = document.getElementById(targetId)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [location.hash, companies.length])

  const applicantsPerJob = useMemo(() => {
    const map = {}
    applications.forEach((a) => {
      const jid = a.jobId?._id || a.jobId
      if (jid) map[jid] = (map[jid] || 0) + 1
    })
    return map
  }, [applications])

  const activeJobsCount = useMemo(
    () => jobs.filter((j) => !j.status || j.status.toLowerCase() === 'open').length,
    [jobs]
  )

  const shortlistedCount = useMemo(
    () => applications.filter((a) => a.status === 'Shortlisted').length,
    [applications]
  )

  const selectedCount = useMemo(
    () => applications.filter((a) => a.status === 'Selected').length,
    [applications]
  )

  const scheduledInterviewsCount = useMemo(
    () => interviews.filter((i) => (i.status || '').toLowerCase() !== 'cancelled').length,
    [interviews]
  )

  const pipelineChartData = useMemo(() => {
    const stages = ['Applied', 'Under Review', 'Shortlisted', 'Selected', 'Rejected']
    const counts = stages.map(
      (st) => applications.filter((a) => (a.status || 'Applied') === st).length
    )
    return {
      labels: stages,
      values: counts,
      label: 'Candidates',
    }
  }, [applications])

  const jobApplicantsChartData = useMemo(() => {
    const topJobs = [...jobs]
      .sort((a, b) => (applicantsPerJob[b._id] || 0) - (applicantsPerJob[a._id] || 0))
      .slice(0, 6)
    return {
      labels: topJobs.map((j) =>
        j.jobTitle.length > 18 ? `${j.jobTitle.slice(0, 18)}…` : j.jobTitle
      ),
      values: topJobs.map((j) => applicantsPerJob[j._id] || 0),
      label: 'Applicants',
    }
  }, [jobs, applicantsPerJob])

  const filteredJobs = useMemo(() => {
    return jobs.filter((j) => {
      const matchesStatus =
        jobStatusFilter === 'all' ||
        (j.status || 'open').toLowerCase() === jobStatusFilter
      const q = jobSearch.trim().toLowerCase()
      const matchesQuery =
        !q ||
        (j.jobTitle || '').toLowerCase().includes(q) ||
        (j.companyId?.companyName || '').toLowerCase().includes(q) ||
        (j.location || '').toLowerCase().includes(q)
      return matchesStatus && matchesQuery
    })
  }, [jobs, jobStatusFilter, jobSearch])

  const filteredApplications = useMemo(() => {
    return applications.filter((a) => {
      const jid = a.jobId?._id || a.jobId
      const matchesJob = selectedJobFilter === 'all' || jid === selectedJobFilter
      const q = applicantSearch.trim().toLowerCase()
      const candidateText = `${a.studentId?.enrollmentNumber || ''} ${a.studentId?.branch || ''} ${a.jobId?.jobTitle || ''} ${a.status || ''}`.toLowerCase()
      return matchesJob && (!q || candidateText.includes(q))
    })
  }, [applications, selectedJobFilter, applicantSearch])

  const openCreateJobModal = () => {
    setEditingJobId(null)
    setJobForm({
      ...INITIAL_JOB_FORM,
      companyId: companies[0]?._id || '',
    })
    setJobModalOpen(true)
  }

  const openEditJobModal = (job) => {
    setEditingJobId(job._id)
    setJobForm({
      companyId: job.companyId?._id || job.companyId || companies[0]?._id || '',
      jobTitle: job.jobTitle || '',
      description: job.description || '',
      requiredSkills: Array.isArray(job.requiredSkills) ? job.requiredSkills.join(', ') : '',
      minimumCGPA: String(job.minimumCGPA ?? 0),
      maximumBacklogs: String(job.maximumBacklogs ?? 0),
      salary: job.salary || '',
      location: job.location || '',
      jobType: job.jobType || 'Full-Time',
      applicationDeadline: job.applicationDeadline
        ? new Date(job.applicationDeadline).toISOString().split('T')[0]
        : '',
      status: job.status || 'open',
    })
    setJobModalOpen(true)
  }

  const handleSaveJob = async (e) => {
    e.preventDefault()
    if (!jobForm.jobTitle.trim() || !jobForm.companyId) {
      setError('Please select a company and enter a job title.')
      return
    }
    setSubmittingJob(true)
    setError('')
    setFeedback('')
    try {
      const payload = {
        companyId: jobForm.companyId,
        jobTitle: jobForm.jobTitle.trim(),
        description: jobForm.description.trim(),
        requiredSkills: jobForm.requiredSkills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        minimumCGPA: Number(jobForm.minimumCGPA) || 0,
        maximumBacklogs: Number(jobForm.maximumBacklogs) || 0,
        salary: jobForm.salary.trim(),
        location: jobForm.location.trim(),
        jobType: jobForm.jobType,
        applicationDeadline: jobForm.applicationDeadline || undefined,
        status: jobForm.status,
      }

      const url = editingJobId ? `/api/jobs/${editingJobId}` : '/api/jobs'
      const method = editingJobId ? 'PUT' : 'POST'
      const res = await authFetch(url, {
        method,
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Could not save job posting')

      setJobModalOpen(false)
      setFeedback(editingJobId ? 'Job posting updated.' : 'New job posting published.')
      await loadData()
    } catch (err) {
      setError(err.message || 'Failed to save job posting')
    } finally {
      setSubmittingJob(false)
    }
  }

  const toggleJobStatus = async (job) => {
    const nextStatus = (job.status || 'open').toLowerCase() === 'open' ? 'closed' : 'open'
    try {
      const res = await authFetch(`/api/jobs/${job._id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      })
      if (res.ok) {
        setFeedback(`Job "${job.jobTitle}" marked as ${nextStatus}.`)
        loadData()
      }
    } catch (err) {
      setError('Failed to update job status.')
    }
  }

  const updateApplicationStatus = async (appId, nextStatus) => {
    try {
      const res = await authFetch(`/api/applications/${appId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      })
      if (res.ok) {
        setApplications((prev) =>
          prev.map((a) => (a._id === appId ? { ...a, status: nextStatus } : a))
        )
        setFeedback(`Application status updated to ${nextStatus}.`)
      }
    } catch (err) {
      setError('Failed to update candidate status.')
    }
  }

  const viewCandidateProfile = async (studentObj) => {
    const sid = studentObj?._id || studentObj
    if (!sid) return
    setCandidateLoading(true)
    setCandidateModal(studentObj)
    try {
      const res = await authFetch(`/api/students/${sid}`)
      if (res.ok) {
        const full = await res.json()
        setCandidateModal(full)
      }
    } catch {
      // Keep partial populated data
    } finally {
      setCandidateLoading(false)
    }
  }

  const openInterviewModal = (app = null) => {
    const firstJob = jobs[0]
    setInterviewForm({
      ...INITIAL_INTERVIEW_FORM,
      studentId: app?.studentId?._id || '',
      jobId: app?.jobId?._id || firstJob?._id || '',
      companyId:
        app?.jobId?.companyId?._id ||
        app?.jobId?.companyId ||
        firstJob?.companyId?._id ||
        companies[0]?._id ||
        '',
    })
    setInterviewModalOpen(true)
  }

  const handleScheduleInterview = async (e) => {
    e.preventDefault()
    if (!interviewForm.studentId || !interviewForm.companyId) {
      setError('Please select a candidate and company to schedule an interview.')
      return
    }
    setSubmittingInterview(true)
    setError('')
    try {
      const res = await authFetch('/api/interviews', {
        method: 'POST',
        body: JSON.stringify(interviewForm),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Failed to schedule interview')

      setInterviewModalOpen(false)
      setFeedback('Interview scheduled successfully.')
      loadData()
    } catch (err) {
      setError(err.message || 'Failed to schedule interview')
    } finally {
      setSubmittingInterview(false)
    }
  }

  const stats = [
    {
      title: 'Active Job Posts',
      value: loading ? '—' : activeJobsCount,
      variant: 'indigo',
      icon: <IconBriefcase size={19} />,
      hint: `${jobs.length} total listings`,
    },
    {
      title: 'Total Applicants',
      value: loading ? '—' : applications.length,
      variant: 'blue',
      icon: <IconUsers size={19} />,
      hint: 'Across all openings',
    },
    {
      title: 'Shortlisted Candidates',
      value: loading ? '—' : shortlistedCount,
      variant: 'amber',
      icon: <IconCheckCircle size={19} />,
      hint: 'Ready for interview rounds',
    },
    {
      title: 'Interviews Scheduled',
      value: loading ? '—' : scheduledInterviewsCount,
      variant: 'blue',
      icon: <IconCalendar size={19} />,
      hint: 'Active interview slots',
    },
    {
      title: 'Selected Candidates',
      value: loading ? '—' : selectedCount,
      variant: 'emerald',
      icon: <IconCheckCircle size={19} />,
      hint: 'Offers extended',
    },
  ]

  return (
    <div>
      {/* Welcome Banner */}
      <section className="portal-hero-banner">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <span className="portal-hero-kicker">
              <IconBriefcase size={13} />
              <span>Talent Acquisition Workspace</span>
            </span>
            <h2 className="portal-hero-title">
              Welcome, {user?.name || 'Recruiter'}
            </h2>
            <p className="portal-hero-desc">
              Publish campus job drives, evaluate incoming student applications, shortlist top candidates, and coordinate interview schedules.
            </p>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <button
              type="button"
              className="btn btn-primary d-inline-flex align-items-center gap-2"
              onClick={openCreateJobModal}
            >
              <IconPlus size={16} />
              <span>Post a New Job</span>
            </button>
            <button
              type="button"
              className="btn btn-outline-primary"
              onClick={() => openInterviewModal(null)}
            >
              Schedule Interview
            </button>
          </div>
        </div>
      </section>

      {feedback && (
        <div className="alert alert-success alert-dismissible d-flex justify-content-between align-items-center">
          <span>{feedback}</span>
          <button type="button" className="btn-close" onClick={() => setFeedback('')} aria-label="Close" />
        </div>
      )}
      {error && (
        <div className="alert alert-danger alert-dismissible d-flex justify-content-between align-items-center">
          <span>{error}</span>
          <button type="button" className="btn-close" onClick={() => setError('')} aria-label="Close" />
        </div>
      )}

      {/* Statistics Row */}
      <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 row-cols-xl-5 g-3 mb-4">
        {stats.map((s) => (
          <div className="col" key={s.title}>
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
            <p className="portal-card-subtitle">Manage your recruitment workflow in one click</p>
          </div>
        </div>
        <div className="portal-action-grid">
          <button type="button" className="portal-action-tile" onClick={openCreateJobModal}>
            <span className="portal-action-icon"><IconPlus size={18} /></span>
            <span>Post a Job</span>
          </button>
          <a href="#applicants" className="portal-action-tile">
            <span className="portal-action-icon"><IconUsers size={18} /></span>
            <span>View Applicants</span>
          </a>
          <a href="#jobs" className="portal-action-tile">
            <span className="portal-action-icon"><IconBriefcase size={18} /></span>
            <span>Manage Jobs</span>
          </a>
          <button type="button" className="portal-action-tile" onClick={() => openInterviewModal(null)}>
            <span className="portal-action-icon"><IconCalendar size={18} /></span>
            <span>Schedule Interviews</span>
          </button>
        </div>
      </div>

      {/* Recruitment Analytics */}
      <section id="analytics" className="row g-4 mb-4">
        <div className="col-12 col-lg-7">
          <div className="portal-card h-100">
            <div className="portal-card-header">
              <div>
                <h3 className="portal-card-title">Applicants per Job Opening</h3>
                <p className="portal-card-subtitle">Candidate volume across top job postings</p>
              </div>
              <IconBarChart size={18} />
            </div>
            {jobApplicantsChartData.labels.length > 0 ? (
              <SimpleChart data={jobApplicantsChartData} type="bar" height={240} />
            ) : (
              <EmptyState title="No job postings yet" message="Post a job to track applicant distribution." />
            )}
          </div>
        </div>

        <div className="col-12 col-lg-5">
          <div className="portal-card h-100">
            <div className="portal-card-header">
              <div>
                <h3 className="portal-card-title">Candidate Pipeline</h3>
                <p className="portal-card-subtitle">Breakdown by application status</p>
              </div>
            </div>
            {applications.length > 0 ? (
              <SimpleChart data={pipelineChartData} type="doughnut" height={240} />
            ) : (
              <EmptyState title="No applications yet" message="Incoming applications will populate pipeline metrics." />
            )}
          </div>
        </div>
      </section>

      {/* Job Management Table */}
      <section id="jobs" className="portal-card mb-4">
        <div className="portal-toolbar">
          <div>
            <h3 className="portal-card-title">Job Management</h3>
            <p className="portal-card-subtitle">Monitor active listings, applicant counts, and deadlines</p>
          </div>
          <div className="portal-toolbar-group">
            <div className="position-relative">
              <input
                type="search"
                className="form-control form-control-sm"
                placeholder="Search jobs..."
                value={jobSearch}
                onChange={(e) => setJobSearch(e.target.value)}
                style={{ minWidth: 190 }}
              />
            </div>
            <select
              className="form-select form-select-sm"
              value={jobStatusFilter}
              onChange={(e) => setJobStatusFilter(e.target.value)}
              style={{ width: 130 }}
            >
              <option value="all">All Status</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </div>

        {filteredJobs.length === 0 ? (
          <EmptyState
            title="No job postings match your filter"
            message="Create a new job opportunity or adjust your search."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreateJobModal}>
                + Post a Job
              </button>
            }
          />
        ) : (
          <div className="portal-table-wrap">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Job Title</th>
                  <th>Status</th>
                  <th>Applicants</th>
                  <th>Posted Date</th>
                  <th>Deadline</th>
                  <th className="text-end">Quick Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredJobs.map((job) => {
                  const count = applicantsPerJob[job._id] || 0
                  const isOpen = (job.status || 'open').toLowerCase() === 'open'
                  return (
                    <tr key={job._id}>
                      <td>
                        <div className="portal-table-title">{job.jobTitle}</div>
                        <div className="small text-muted">
                          {job.companyId?.companyName || 'Company'} {job.location ? `• ${job.location}` : ''}
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={isOpen ? 'Active' : 'Closed'} />
                      </td>
                      <td>
                        <span className="fw-semibold" style={{ color: '#0f172a' }}>{count}</span>
                      </td>
                      <td>
                        {job.createdAt ? new Date(job.createdAt).toLocaleDateString() : '—'}
                      </td>
                      <td>
                        {job.applicationDeadline
                          ? new Date(job.applicationDeadline).toLocaleDateString()
                          : 'Open'}
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-2 flex-wrap justify-content-end">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => {
                              setSelectedJobFilter(job._id)
                              document.getElementById('applicants')?.scrollIntoView({ behavior: 'smooth' })
                            }}
                          >
                            View Applicants
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => openEditJobModal(job)}
                          >
                            Edit Job
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => toggleJobStatus(job)}
                          >
                            {isOpen ? 'Close' : 'Reopen'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent Applicants Table */}
      <section id="applicants" className="portal-card mb-4">
        <div className="portal-toolbar">
          <div>
            <h3 className="portal-card-title">Recent Applicants</h3>
            <p className="portal-card-subtitle">Review candidates, update statuses, and schedule interviews</p>
          </div>
          <div className="portal-toolbar-group">
            <div className="position-relative d-flex align-items-center">
              <span className="position-absolute ms-2 text-muted" style={{ pointerEvents: 'none' }}>
                <IconSearch size={14} />
              </span>
              <input
                type="search"
                className="form-control form-control-sm ps-4"
                placeholder="Search applicants..."
                value={applicantSearch}
                onChange={(e) => setApplicantSearch(e.target.value)}
                style={{ minWidth: 190 }}
              />
            </div>
            <select
              className="form-select form-select-sm"
              value={selectedJobFilter}
              onChange={(e) => setSelectedJobFilter(e.target.value)}
              style={{ maxWidth: 200 }}
            >
              <option value="all">All Job Postings</option>
              {jobs.map((j) => (
                <option key={j._id} value={j._id}>
                  {j.jobTitle}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredApplications.length === 0 ? (
          <EmptyState
            title="No applicants found"
            message="Applications submitted by students will appear here for review."
          />
        ) : (
          <div className="portal-table-wrap">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Job Title</th>
                  <th>Applied Date</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredApplications.slice(0, 15).map((app) => (
                  <tr key={app._id}>
                    <td>
                      <div className="portal-table-title">
                        {app.studentId?.enrollmentNumber || 'Student Candidate'}
                      </div>
                      <div className="small text-muted">
                        {app.studentId?.branch || 'Branch N/A'} • CGPA: {app.studentId?.cgpa ?? '—'}
                      </div>
                    </td>
                    <td>{app.jobId?.jobTitle || 'Job Posting'}</td>
                    <td>
                      {app.applicationDate
                        ? new Date(app.applicationDate).toLocaleDateString()
                        : '—'}
                    </td>
                    <td>
                      <StatusBadge status={app.status || 'Applied'} />
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex align-items-center gap-2 flex-wrap justify-content-end">
                        <select
                          className="form-select form-select-sm"
                          style={{ width: 140 }}
                          value={app.status || 'Applied'}
                          onChange={(e) => updateApplicationStatus(app._id, e.target.value)}
                          aria-label="Update applicant status"
                        >
                          <option value="Applied">Applied</option>
                          <option value="Under Review">Under Review</option>
                          <option value="Shortlisted">Shortlisted</option>
                          <option value="Rejected">Rejected</option>
                          <option value="Selected">Selected</option>
                        </select>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => viewCandidateProfile(app.studentId)}
                        >
                          View Profile
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => openInterviewModal(app)}
                        >
                          Interview
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Scheduled Interviews Section */}
      <section id="interviews" className="portal-card">
        <div className="portal-card-header">
          <div>
            <h3 className="portal-card-title">Scheduled Interviews</h3>
            <p className="portal-card-subtitle">Upcoming and recent candidate interviews</p>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => openInterviewModal(null)}
          >
            + Schedule Interview
          </button>
        </div>

        {interviews.length === 0 ? (
          <EmptyState
            icon={<IconCalendar size={22} />}
            title="No interviews scheduled yet"
            message="Use the Schedule Interview button to set up candidate rounds."
          />
        ) : (
          <div className="portal-table-wrap">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Role & Company</th>
                  <th>Date & Time</th>
                  <th>Mode</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {interviews.slice(0, 10).map((it) => (
                  <tr key={it._id}>
                    <td className="portal-table-title">
                      {it.studentId?.enrollmentNumber || 'Candidate'}
                    </td>
                    <td>
                      <div>{it.jobId?.jobTitle || 'Role'}</div>
                      <div className="small text-muted">{it.companyId?.companyName || ''}</div>
                    </td>
                    <td>
                      {it.interviewDate ? new Date(it.interviewDate).toLocaleDateString() : 'TBD'}{' '}
                      {it.interviewTime ? `• ${it.interviewTime}` : ''}
                    </td>
                    <td>{it.mode || 'Online'}</td>
                    <td>
                      <StatusBadge status={it.status || 'Scheduled'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Post / Edit Job Modal */}
      {jobModalOpen && (
        <div className="portal-modal-backdrop" role="dialog" aria-modal="true" aria-label="Job Posting Form">
          <div className="portal-modal">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">{editingJobId ? 'Edit Job Posting' : 'Post a New Job'}</h5>
              <button type="button" className="btn-close" onClick={() => setJobModalOpen(false)} aria-label="Close" />
            </div>
            <form onSubmit={handleSaveJob}>
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label small">Company *</label>
                  <select
                    className="form-select"
                    value={jobForm.companyId}
                    onChange={(e) => setJobForm({ ...jobForm, companyId: e.target.value })}
                    required
                  >
                    <option value="">Select company...</option>
                    {companies.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.companyName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label small">Job Title *</label>
                  <input
                    className="form-control"
                    value={jobForm.jobTitle}
                    onChange={(e) => setJobForm({ ...jobForm, jobTitle: e.target.value })}
                    placeholder="e.g. Software Development Engineer"
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small">Location</label>
                  <input
                    className="form-control"
                    value={jobForm.location}
                    onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                    placeholder="e.g. Bengaluru / Hybrid"
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small">Salary / Package</label>
                  <input
                    className="form-control"
                    value={jobForm.salary}
                    onChange={(e) => setJobForm({ ...jobForm, salary: e.target.value })}
                    placeholder="e.g. 10 LPA"
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label small">Min CGPA</label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-control"
                    value={jobForm.minimumCGPA}
                    onChange={(e) => setJobForm({ ...jobForm, minimumCGPA: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label small">Max Backlogs</label>
                  <input
                    type="number"
                    className="form-control"
                    value={jobForm.maximumBacklogs}
                    onChange={(e) => setJobForm({ ...jobForm, maximumBacklogs: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label small">Deadline</label>
                  <input
                    type="date"
                    className="form-control"
                    value={jobForm.applicationDeadline}
                    onChange={(e) => setJobForm({ ...jobForm, applicationDeadline: e.target.value })}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label small">Required Skills (comma separated)</label>
                  <input
                    className="form-control"
                    value={jobForm.requiredSkills}
                    onChange={(e) => setJobForm({ ...jobForm, requiredSkills: e.target.value })}
                    placeholder="React, Node.js, SQL"
                  />
                </div>
                <div className="col-12">
                  <label className="form-label small">Description</label>
                  <textarea
                    rows="3"
                    className="form-control"
                    value={jobForm.description}
                    onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                    placeholder="Role responsibilities and eligibility notes..."
                  />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <button type="button" className="btn btn-secondary" onClick={() => setJobModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submittingJob}>
                  {submittingJob ? 'Saving...' : editingJobId ? 'Save Changes' : 'Publish Job'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      {interviewModalOpen && (
        <div className="portal-modal-backdrop" role="dialog" aria-modal="true" aria-label="Schedule Interview">
          <div className="portal-modal">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Schedule Interview</h5>
              <button type="button" className="btn-close" onClick={() => setInterviewModalOpen(false)} aria-label="Close" />
            </div>
            <form onSubmit={handleScheduleInterview}>
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label small">Candidate *</label>
                  <select
                    className="form-select"
                    value={interviewForm.studentId}
                    onChange={(e) => setInterviewForm({ ...interviewForm, studentId: e.target.value })}
                    required
                  >
                    <option value="">Select applicant...</option>
                    {Array.from(
                      new Map(
                        applications
                          .filter((a) => a.studentId?._id)
                          .map((a) => [a.studentId._id, a.studentId])
                      ).values()
                    ).map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.enrollmentNumber || s._id} {s.branch ? `(${s.branch})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label small">Company *</label>
                  <select
                    className="form-select"
                    value={interviewForm.companyId}
                    onChange={(e) => setInterviewForm({ ...interviewForm, companyId: e.target.value })}
                    required
                  >
                    <option value="">Select company...</option>
                    {companies.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.companyName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label small">Job Role</label>
                  <select
                    className="form-select"
                    value={interviewForm.jobId}
                    onChange={(e) => setInterviewForm({ ...interviewForm, jobId: e.target.value })}
                  >
                    <option value="">Select job...</option>
                    {jobs.map((j) => (
                      <option key={j._id} value={j._id}>
                        {j.jobTitle}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label small">Interview Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={interviewForm.interviewDate}
                    onChange={(e) => setInterviewForm({ ...interviewForm, interviewDate: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small">Time</label>
                  <input
                    type="time"
                    className="form-control"
                    value={interviewForm.interviewTime}
                    onChange={(e) => setInterviewForm({ ...interviewForm, interviewTime: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small">Mode</label>
                  <select
                    className="form-select"
                    value={interviewForm.mode}
                    onChange={(e) => setInterviewForm({ ...interviewForm, mode: e.target.value })}
                  >
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label small">Location / Meeting Link</label>
                  <input
                    className="form-control"
                    value={interviewForm.mode === 'Offline' ? interviewForm.location : interviewForm.meetingLink}
                    onChange={(e) =>
                      setInterviewForm({
                        ...interviewForm,
                        [interviewForm.mode === 'Offline' ? 'location' : 'meetingLink']: e.target.value,
                      })
                    }
                    placeholder={interviewForm.mode === 'Offline' ? 'Room / Campus Venue' : 'https://meet...'}
                  />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 mt-4">
                <button type="button" className="btn btn-secondary" onClick={() => setInterviewModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submittingInterview}>
                  {submittingInterview ? 'Scheduling...' : 'Schedule Interview'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Candidate Profile Modal */}
      {candidateModal && (
        <div className="portal-modal-backdrop" role="dialog" aria-modal="true" aria-label="Candidate Profile">
          <div className="portal-modal">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Candidate Profile</h5>
              <button type="button" className="btn-close" onClick={() => setCandidateModal(null)} aria-label="Close" />
            </div>
            {candidateLoading ? (
              <div className="py-4 text-center text-muted">Loading candidate details...</div>
            ) : (
              <div className="d-flex flex-column gap-2 small">
                <div><strong>Name:</strong> {candidateModal.userId?.name || 'Student'}</div>
                <div><strong>Email:</strong> {candidateModal.userId?.email || '—'}</div>
                <div><strong>Enrollment:</strong> {candidateModal.enrollmentNumber || '—'}</div>
                <div><strong>Course & Branch:</strong> {candidateModal.course || '—'} {candidateModal.branch ? `• ${candidateModal.branch}` : ''}</div>
                <div><strong>Year:</strong> {candidateModal.year || '—'}</div>
                <div><strong>CGPA:</strong> {candidateModal.cgpa ?? '—'}</div>
                <div><strong>Backlogs:</strong> {candidateModal.backlogs ?? 0}</div>
                <div>
                  <strong>Skills:</strong>{' '}
                  {Array.isArray(candidateModal.skills) && candidateModal.skills.length
                    ? candidateModal.skills.join(', ')
                    : '—'}
                </div>
                <div>
                  <strong>Certifications:</strong>{' '}
                  {Array.isArray(candidateModal.certifications) && candidateModal.certifications.length
                    ? candidateModal.certifications.join(', ')
                    : '—'}
                </div>
              </div>
            )}
            <div className="d-flex justify-content-end mt-4">
              <button type="button" className="btn btn-secondary" onClick={() => setCandidateModal(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
