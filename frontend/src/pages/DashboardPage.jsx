import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronDown,
  CircleCheck,
  Clock3,
  FileText,
  LayoutDashboard,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import useAuth from '../context/useAuth'
import api from '../api/client'
import ApplicationDialog from '../components/ApplicationDialog'

const statuses = ['Applied', 'Interview', 'Selected', 'Rejected']
const statusColors = {
  Applied: '#6481ee',
  Interview: '#d8a23b',
  Selected: '#36a582',
  Rejected: '#db6d74',
}

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
}

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'JT'

function StatusBadge({ status }) {
  return (
    <span className={`status-badge status-${status?.toLowerCase() || 'applied'}`}>
      <span className="status-dot" />
      {status || 'Applied'}
    </span>
  )
}

function StatCard({ label, value, icon: Icon, tone, helper }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon stat-icon-${tone}`}><Icon size={19} /></div>
      <div className="stat-card-content">
        <span className="stat-label">{label}</span>
        <strong>{value}</strong>
        <span className="stat-helper">{helper}</span>
      </div>
      <div className={`stat-spark stat-spark-${tone}`} aria-hidden="true">
        <TrendingUp size={19} />
      </div>
    </article>
  )
}

export default function DashboardPage() {
  const { user, logout } = useAuth()
  const [applications, setApplications] = useState([])
  const [allApplications, setAllApplications] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [loading, setLoading] = useState(true)
  const [statsLoading, setStatsLoading] = useState(true)
  const [error, setError] = useState('')
  const [statsError, setStatsError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingApplication, setEditingApplication] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const refresh = useCallback(() => {
    setRefreshKey((key) => key + 1)
  }, [])

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(async () => {
      setLoading(true)
      setError('')
      const params = {}
      if (search.trim()) params.search = search.trim()
      if (statusFilter !== 'All statuses') params.status = statusFilter

      try {
        const { data } = await api.get('/api/jobs', { params })
        if (active) setApplications(data.data)
      } catch (requestError) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              'We could not load your applications. Please try again.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }, search ? 250 : 0)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [search, statusFilter, refreshKey])

  useEffect(() => {
    let active = true

    const loadStatistics = async () => {
      setStatsLoading(true)
      setStatsError('')
      try {
        const { data } = await api.get('/api/jobs')
        if (active) setAllApplications(data.data)
      } catch (requestError) {
        if (active) {
          setStatsError(
            requestError.response?.data?.message ||
              'Statistics are temporarily unavailable.',
          )
        }
      } finally {
        if (active) setStatsLoading(false)
      }
    }

    loadStatistics()
    return () => {
      active = false
    }
  }, [refreshKey])

  const statistics = useMemo(() => {
    const countByStatus = (status) =>
      allApplications.filter((application) => application.status === status).length

    return [
      { label: 'Total applications', value: allApplications.length, icon: BriefcaseBusiness, tone: 'blue', helper: 'Your active pipeline' },
      { label: 'Applied', value: countByStatus('Applied'), icon: Send, tone: 'purple', helper: 'Waiting to hear back' },
      { label: 'Interviews', value: countByStatus('Interview'), icon: CalendarDays, tone: 'amber', helper: 'Conversations in motion' },
      { label: 'Selected', value: countByStatus('Selected'), icon: CircleCheck, tone: 'green', helper: 'Offers and wins' },
      { label: 'Rejected', value: countByStatus('Rejected'), icon: ArrowDownRight, tone: 'rose', helper: 'Keep moving forward' },
    ]
  }, [allApplications])

  const chartData = useMemo(
    () => statuses.map((status) => ({
      name: status,
      value: allApplications.filter((application) => application.status === status).length,
    })),
    [allApplications],
  )

  const openNewApplication = () => {
    setEditingApplication(null)
    setDialogOpen(true)
  }

  const openEditApplication = (application) => {
    setEditingApplication(application)
    setDialogOpen(true)
  }

  const deleteApplication = async (application) => {
    if (!window.confirm(`Delete the application at ${application.company}?`)) return

    setError('')
    try {
      await api.delete(`/api/jobs/${application._id}`)
      refresh()
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'Unable to delete this application. Please try again.',
      )
    }
  }

  const handleLogout = () => {
    logout()
  }

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <Link className="brand-lockup" to="/dashboard">
          <span className="brand-mark"><BriefcaseBusiness size={19} /></span>
          <span>JobTrack</span>
        </Link>

        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <Link className="sidebar-link active" to="/dashboard">
            <LayoutDashboard size={18} />
            <span>Overview</span>
          </Link>
        </nav>

        <div className="sidebar-tip">
          <div className="tip-icon"><Sparkles size={17} /></div>
          <strong>Stay in motion</strong>
          <p>Small, consistent steps make a meaningful search.</p>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="avatar avatar-sidebar">{getInitials(user?.name)}</div>
            <div className="sidebar-user-copy">
              <strong>{user?.name || 'JobTrack member'}</strong>
              <span>Personal workspace</span>
            </div>
            <button aria-label="Sign out" className="icon-button sidebar-logout" onClick={handleLogout} title="Sign out" type="button">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-separator">/</span>
            <strong>Overview</strong>
          </div>
          <div className="topbar-user">
            <div className="topbar-greeting">
              <span>Welcome back,</span>
              <strong>{user?.name?.split(' ')[0] || 'there'}</strong>
            </div>
            <div className="avatar">{getInitials(user?.name)}</div>
            <button aria-label="Sign out" className="icon-button topbar-logout" onClick={handleLogout} title="Sign out" type="button">
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="page-heading">
            <div>
              <span className="eyebrow">YOUR JOB SEARCH, ORGANIZED</span>
              <h1>Good morning, {user?.name?.split(' ')[0] || 'there'} <span className="heading-wave">✦</span></h1>
              <p>Here’s a clear view of your progress and what’s next.</p>
            </div>
            <button className="button button-primary new-application-button" onClick={openNewApplication} type="button">
              <Plus size={18} />
              <span>Add application</span>
            </button>
          </section>

          {statsError && <div className="inline-alert" role="alert">{statsError}</div>}
          <section aria-label="Application statistics" className="stats-grid">
            {statistics.map((stat) => (
              <StatCard
                helper={stat.helper}
                icon={stat.icon}
                key={stat.label}
                label={stat.label}
                tone={stat.tone}
                value={statsLoading ? '—' : stat.value}
              />
            ))}
          </section>

          <section className="dashboard-lower-grid">
            <div className="panel applications-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">YOUR PIPELINE</span>
                  <h2>Applications</h2>
                </div>
                <span className="panel-count">{applications.length} shown</span>
              </div>

              <div className="filters-row">
                <label className="search-field">
                  <Search size={17} />
                  <input
                    aria-label="Search company or role"
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search company or role"
                    type="search"
                    value={search}
                  />
                  {search && (
                    <button aria-label="Clear search" className="icon-button clear-search" onClick={() => setSearch('')} type="button">
                      <X size={15} />
                    </button>
                  )}
                </label>
                <label className="status-filter">
                  <span className="sr-only">Filter by status</span>
                  <select onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
                    <option>All statuses</option>
                    {statuses.map((status) => <option key={status}>{status}</option>)}
                  </select>
                  <ChevronDown size={16} />
                </label>
              </div>

              {error && <div className="inline-alert" role="alert">{error}</div>}

              <div className="table-wrap">
                <table className="applications-table">
                  <thead>
                    <tr>
                      <th>Company & role</th>
                      <th>Location</th>
                      <th>Date applied</th>
                      <th>Status</th>
                      <th><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td className="table-state" colSpan="5">
                          <span className="spinner" />
                          Loading your applications…
                        </td>
                      </tr>
                    ) : applications.length === 0 ? (
                      <tr>
                        <td className="table-state table-empty" colSpan="5">
                          <div className="empty-icon"><FileText size={23} /></div>
                          <strong>{search || statusFilter !== 'All statuses' ? 'No matching applications' : 'Your pipeline starts here'}</strong>
                          <span>
                            {search || statusFilter !== 'All statuses'
                              ? 'Try another search or clear your filters.'
                              : 'Add your first role to keep every opportunity in view.'}
                          </span>
                          {search || statusFilter !== 'All statuses' ? (
                            <button
                              className="text-button"
                              onClick={() => {
                                setSearch('')
                                setStatusFilter('All statuses')
                              }}
                              type="button"
                            >
                              Clear filters
                            </button>
                          ) : (
                            <button className="button button-secondary empty-cta" onClick={openNewApplication} type="button">
                              <Plus size={16} /> Add first application
                            </button>
                          )}
                        </td>
                      </tr>
                    ) : (
                      applications.map((application) => (
                        <tr key={application._id}>
                          <td>
                            <div className="company-cell">
                              <div className="company-monogram">{application.company?.slice(0, 1)?.toUpperCase() || 'J'}</div>
                              <div className="company-details">
                                <strong>{application.company}</strong>
                                <span>{application.role}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="location-cell">
                              <MapPin size={14} />
                              {application.location || '—'}
                            </span>
                          </td>
                          <td className="date-cell">{formatDate(application.applicationDate)}</td>
                          <td><StatusBadge status={application.status} /></td>
                          <td>
                            <div className="row-actions">
                              <button aria-label={`Edit ${application.company}`} className="icon-button row-action" onClick={() => openEditApplication(application)} title="Edit" type="button">
                                <Pencil size={15} />
                              </button>
                              <button aria-label={`Delete ${application.company}`} className="icon-button row-action row-action-delete" onClick={() => deleteApplication(application)} title="Delete" type="button">
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <div className="table-footer">
                <span>Showing {applications.length} {applications.length === 1 ? 'application' : 'applications'}</span>
                <span className="table-footer-note"><Check size={14} /> Synced with your workspace</span>
              </div>
            </div>

            <aside className="panel progress-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">AT A GLANCE</span>
                  <h2>Pipeline mix</h2>
                </div>
                <span className="chart-period"><Clock3 size={14} /> All time</span>
              </div>

              {statsLoading ? (
                <div className="chart-loading"><span className="spinner" /> Loading overview…</div>
              ) : allApplications.length === 0 ? (
                <div className="chart-empty">
                  <div className="chart-empty-icon"><TrendingUp size={20} /></div>
                  <strong>Your progress will show here</strong>
                  <span>Add applications to see your pipeline at a glance.</span>
                </div>
              ) : (
                <>
                  <div className="chart-container">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          dataKey="value"
                          cx="50%"
                          cy="50%"
                          innerRadius={66}
                          outerRadius={90}
                          paddingAngle={4}
                          stroke="none"
                        >
                          {chartData.map((item) => <Cell fill={statusColors[item.name]} key={item.name} />)}
                        </Pie>
                        <Tooltip
                          formatter={(value, name) => [`${value} ${value === 1 ? 'application' : 'applications'}`, name]}
                          contentStyle={{ borderRadius: 12, border: '1px solid #e8ebf1', boxShadow: '0 8px 24px rgba(28, 38, 58, .08)' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="chart-center">
                      <strong>{allApplications.length}</strong>
                      <span>Total roles</span>
                    </div>
                  </div>
                  <div className="chart-legend">
                    {chartData.map((item) => (
                      <div className="legend-row" key={item.name}>
                        <span className="legend-name"><span style={{ backgroundColor: statusColors[item.name] }} />{item.name}</span>
                        <strong>{item.value}</strong>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </aside>
          </section>

          <section className="encouragement-banner">
            <div className="banner-icon"><Sparkles size={19} /></div>
            <div>
              <strong>Every application is progress.</strong>
              <span>Keep your momentum going — your next opportunity could be just around the corner.</span>
            </div>
            <div className="banner-decoration"><ArrowUpRight size={26} /></div>
          </section>
        </div>
      </main>

      {dialogOpen && (
        <ApplicationDialog
          application={editingApplication}
          key={editingApplication?._id || 'new-application'}
          onClose={() => setDialogOpen(false)}
          onSaved={refresh}
        />
      )}
    </div>
  )
}
