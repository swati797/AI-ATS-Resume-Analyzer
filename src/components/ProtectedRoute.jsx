import React, { useContext } from 'react'
import { Navigate } from 'react-router-dom'
import AuthContext from '../context/AuthContext'

export default function ProtectedRoute({ children, roles }) {
  const { user } = useContext(AuthContext)
  console.log("Logged in user:", user);
  console.log("User role:", user?.role);
  if (!user) return <Navigate to="/login" replace />
  if (roles && roles.length && !roles.includes(user.role)) return <Navigate to="/login" replace />
  return children
}
