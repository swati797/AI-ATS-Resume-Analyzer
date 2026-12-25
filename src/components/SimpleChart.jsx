import React from 'react'
import { Bar, Doughnut, Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Filler,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Filler,
  Title,
  Tooltip,
  Legend
)

const PALETTE = [
  'rgba(67, 56, 202, 0.85)',
  'rgba(37, 99, 235, 0.85)',
  'rgba(16, 185, 129, 0.85)',
  'rgba(245, 158, 11, 0.85)',
  'rgba(239, 68, 68, 0.85)',
  'rgba(100, 116, 139, 0.85)',
]

export default function SimpleChart({
  data,
  type = 'bar',
  colors,
  height = 250,
}) {
  const labels = data?.labels || []
  const values = data?.values || []
  const label = data?.label || 'Count'

  const baseColor = colors || (type === 'doughnut' ? PALETTE : 'rgba(67, 56, 202, 0.85)')

  const cfg = {
    labels,
    datasets: [
      {
        label,
        data: values,
        backgroundColor: type === 'line' ? 'rgba(67, 56, 202, 0.12)' : baseColor,
        borderColor: type === 'doughnut' ? '#ffffff' : 'rgba(67, 56, 202, 1)',
        borderWidth: type === 'doughnut' ? 2 : type === 'line' ? 2.5 : 0,
        borderRadius: type === 'bar' ? 8 : 0,
        maxBarThickness: 42,
        tension: 0.35,
        fill: type === 'line',
        pointBackgroundColor: '#4338ca',
        pointRadius: type === 'line' ? 4 : 0,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: type === 'doughnut',
        position: 'bottom',
        labels: {
          usePointStyle: true,
          padding: 14,
          color: '#475569',
          font: { family: 'Inter, system-ui, sans-serif', size: 12, weight: '600' },
        },
      },
      tooltip: {
        backgroundColor: '#0f172a',
        padding: 10,
        cornerRadius: 8,
        titleFont: { family: 'Inter, system-ui, sans-serif', size: 12, weight: '700' },
        bodyFont: { family: 'Inter, system-ui, sans-serif', size: 12 },
      },
    },
    scales:
      type === 'doughnut'
        ? undefined
        : {
            x: {
              grid: { display: false },
              ticks: {
                color: '#64748b',
                font: { family: 'Inter, system-ui, sans-serif', size: 11, weight: '500' },
              },
            },
            y: {
              beginAtZero: true,
              grid: { color: '#f1f5f9' },
              ticks: {
                precision: 0,
                color: '#64748b',
                font: { family: 'Inter, system-ui, sans-serif', size: 11 },
              },
            },
          },
  }

  return (
    <div style={{ position: 'relative', height, width: '100%' }}>
      {type === 'doughnut' ? (
        <Doughnut data={cfg} options={options} />
      ) : type === 'line' ? (
        <Line data={cfg} options={options} />
      ) : (
        <Bar data={cfg} options={options} />
      )}
    </div>
  )
}
