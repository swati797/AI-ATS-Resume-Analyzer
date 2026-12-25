import React, { useContext, useEffect, useState } from 'react'
import AuthContext from '../context/AuthContext'
import EmptyState from '../components/EmptyState'
import { IconBell } from '../components/PortalIcons'

export default function NotificationsPage() {
  const { authFetch, user } = useContext(AuthContext)
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      if (!user) return
      setLoading(true)
      try {
        const res = await authFetch('/api/notifications?userId=' + user.id)
        const data = await res.json()
        if (res.ok) setNotes(Array.isArray(data) ? data : [])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user])

  const markRead = async (id) => {
    await authFetch('/api/notifications/' + id + '/read', { method: 'PUT' })
    setNotes((n) => n.map((x) => (x._id === id ? { ...x, isRead: true } : x)))
  }

  return (
    <div className="portal-card">
      <div className="portal-card-header">
        <div>
          <h2 className="portal-card-title">Notifications</h2>
          <p className="portal-card-subtitle">
            Updates on your applications, interviews, and placement status
          </p>
        </div>
        {notes.some((n) => !n.isRead) && (
          <span className="portal-badge portal-badge-info">
            {notes.filter((n) => !n.isRead).length} unread
          </span>
        )}
      </div>

      {loading ? (
        <div className="text-center py-4 text-muted">Loading notifications...</div>
      ) : notes.length === 0 ? (
        <EmptyState
          icon={<IconBell size={22} />}
          title="No notifications yet"
          message="You're all caught up! Alerts from recruiters and placement admins appear here."
        />
      ) : (
        <div className="portal-feed">
          {notes.map((n) => (
            <div
              key={n._id}
              className="portal-feed-item justify-content-between align-items-center"
              style={{
                background: n.isRead ? '#ffffff' : '#eff6ff',
                borderColor: n.isRead ? '#e2e8f0' : '#bfdbfe',
              }}
            >
              <div className="d-flex align-items-start gap-3">
                <div className="portal-feed-dot">
                  <IconBell size={16} />
                </div>
                <div>
                  <div className="portal-feed-title">{n.title}</div>
                  <div className="portal-feed-meta">{n.message}</div>
                  <div className="portal-feed-meta">
                    {new Date(n.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>
              {!n.isRead && (
                <button
                  className="btn btn-sm btn-outline-primary flex-shrink-0"
                  onClick={() => markRead(n._id)}
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
