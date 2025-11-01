import React, { createContext, useContext, useMemo, useState, useEffect } from 'react'

const AuthContext = createContext(null)

const STORAGE_KEY = 'feedback_auth'

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : { username: '', password: '', role: '', user: null }
    } catch {
      return { username: '', password: '', role: '', user: null }
    }
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(auth))
  }, [auth])

  const isAuthenticated = !!auth?.username && !!auth?.password && !!auth?.role

  async function login(username, password) {
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: 'Basic ' + btoa(`${username}:${password}`) }
    })
    if (!res.ok) throw new Error('Invalid credentials')
    const data = await res.json()
    const user = data.user
    let role = user?.role
    if (!role) {
      const probe = await fetch('/api/admin/users', {
        headers: { Authorization: 'Basic ' + btoa(`${username}:${password}`) }
      })
      role = probe.ok ? 'admin' : 'student'
    }
    setAuth({ username, password, role, user })
    return { role, user }
  }

  function logout() { setAuth({ username: '', password: '', role: '', user: null }) }

  const value = useMemo(() => ({
    isAuthenticated,
    user: auth.user || (auth.username ? { username: auth.username, role: auth.role } : null),
    role: auth.role,
    credentials: auth.username && auth.password ? `${auth.username}:${auth.password}` : '',
    login,
    logout,
    setUser(u) { setAuth(prev => ({ ...prev, user: u })) }
  }), [isAuthenticated, auth])

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}


