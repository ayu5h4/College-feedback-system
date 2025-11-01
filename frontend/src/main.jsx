import React from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom'
import App from './App'
import LoginPage from './pages/LoginPage'
import StudentDashboard from './pages/StudentDashboard'
import AdminDashboard from './pages/AdminDashboard'
import TeacherDashboard from './pages/TeacherDashboard'
import { ProtectedRoute } from './App'
import './styles.css'

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Navigate to="/login" /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/dashboard/student', element: <ProtectedRoute role="student"><StudentDashboard /></ProtectedRoute> },
      { path: '/dashboard/admin', element: <ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute> },
      { path: '/dashboard/teacher', element: <ProtectedRoute role="teacher"><TeacherDashboard /></ProtectedRoute> },
      { path: '*', element: <LoginPage /> }
    ]
  }
], {
  future: { v7_startTransition: true, v7_relativeSplatPath: true }
})

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
)


