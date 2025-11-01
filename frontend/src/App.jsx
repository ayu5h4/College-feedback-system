import React from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider, useTheme } from './context/ThemeContext'
import LoginPage from './pages/LoginPage'
import StudentDashboard from './pages/StudentDashboard'
import AdminDashboard from './pages/AdminDashboard'

export function ProtectedRoute({ children, role }) {
  const { isAuthenticated, user } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" />
  if (role && user?.role !== role) return <Navigate to="/login" />
  return children
}

function Header() {
  const { theme, toggleTheme } = useTheme()
  const { isAuthenticated, user, logout } = useAuth()
  return (
    <header className="app-header">
      <div className="brand">Feedback System</div>
      <div className="spacer" />
      <button className="theme-toggle" onClick={toggleTheme}>
        {theme === 'dark' ? 'Light' : 'Dark'} Mode
      </button>
      {isAuthenticated && (
        <div className="user-box">
          <span>{user?.username} ({user?.role})</span>
          <button onClick={logout}>Logout</button>
        </div>
      )}
    </header>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Header />
        <main className="container">
          <Outlet />
        </main>
      </AuthProvider>
    </ThemeProvider>
  )}


