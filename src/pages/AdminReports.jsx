import React, { useContext, useEffect, useState } from 'react'
import AuthContext from '../context/AuthContext'
import StatCard from '../components/StatCard'
import SimpleChart from '../components/SimpleChart'
import { IconAward, IconTrendingUp, IconUsers } from '../components/PortalIcons'

export default function AdminReports() {
  const { authFetch } = useContext(AuthContext)
  const [stats, setStats] = useState({})

  const load = async () => {
    const res = await authFetch('/api/stats/overview')
    if (!res.ok) return
    const data = await res.json()
    setStats(data)
  }

  useEffect(() => {
    load()
  }, [])

  const totalStudents = Number(stats.totalStudents) || 0
  const totalPlacements = Number(stats.totalPlacements) || 0
  const unplaced = Math.max(0, totalStudents - totalPlacements)

  return (
    <div>
      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <StatCard
            title="Total Students"
            value={stats.totalStudents ?? '—'}
            variant="indigo"
            icon={<IconUsers size={19} />}
          />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            title="Total Placements"
            value={stats.totalPlacements ?? '—'}
            variant="emerald"
            icon={<IconAward size={19} />}
          />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            title="Placement Rate"
            value={stats.placementPercent !== undefined ? `${stats.placementPercent}%` : '—'}
            variant="blue"
            icon={<IconTrendingUp size={19} />}
          />
        </div>
      </div>

      <div className="portal-card">
        <div className="portal-card-header">
          <div>
            <h2 className="portal-card-title">Placement Ratio Overview</h2>
            <p className="portal-card-subtitle">
              Placed students versus remaining registered cohort
            </p>
          </div>
        </div>
        <SimpleChart
          type="doughnut"
          height={280}
          data={{
            labels: ['Placed Students', 'Unplaced / Seeking'],
            values: [totalPlacements, unplaced],
            label: 'Students',
          }}
        />
      </div>
    </div>
  )
}
