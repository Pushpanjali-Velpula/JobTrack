import { useCallback, useMemo, useState } from 'react'
import api from '../api/client'
import AuthContext from './AuthContext'

const readStoredUser = () => {
  const storedUser = window.sessionStorage.getItem('jobtrack_user')
  return storedUser ? JSON.parse(storedUser) : null
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)
  const [token, setToken] = useState(() =>
    window.sessionStorage.getItem('jobtrack_token'),
  )

  const saveSession = useCallback((data) => {
    window.sessionStorage.setItem('jobtrack_token', data.token)
    window.sessionStorage.setItem('jobtrack_user', JSON.stringify(data.user))
    setToken(data.token)
    setUser(data.user)
  }, [])

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/api/auth/login', credentials)
    saveSession(data)
    return data.user
  }, [saveSession])

  const register = useCallback(async (details) => {
    const { data } = await api.post('/api/auth/register', details)
    saveSession(data)
    return data.user
  }, [saveSession])

  const logout = useCallback(() => {
    window.sessionStorage.removeItem('jobtrack_token')
    window.sessionStorage.removeItem('jobtrack_user')
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, token, login, register, logout }),
    [user, token, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
