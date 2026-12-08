'use client'
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Cookies from 'js-cookie'
import { authApi } from '@/lib/api'
import type { User } from '@/types'

export const GUEST_USER: User = {
  id: 'local-guest-user',
  email: 'guest@privacyeye.local',
  full_name: 'Guest User',
  role: 'USER',
  is_verified: true,
  is_active: true,
  scans_used_this_month: 0,
  scans_limit: 10000,
  created_at: new Date(0).toISOString(),
}

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string, remember_me?: boolean) => Promise<void>
  register: (email: string, password: string, confirm_password?: string, full_name?: string) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function clearStoredTokens() {
  Cookies.remove('access_token')
  Cookies.remove('refresh_token')
  Cookies.remove('logged_in')
  if (typeof window !== 'undefined') {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('logged_in')
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(GUEST_USER)
  const [isLoading, setIsLoading] = useState<boolean>(false)

  const refreshUser = useCallback(async () => {
    try {
      const res = await authApi.me()
      setUser(res.data || GUEST_USER)
    } catch {
      clearStoredTokens()
      setUser(GUEST_USER)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const login = async (email: string, password: string, remember_me: boolean = false) => {
    setIsLoading(true)
    try {
      const res = await authApi.login(email, password, remember_me)
      const userData = res.user || res.data?.user
      setUser(userData || GUEST_USER)
    } finally {
      setIsLoading(false)
    }
  }

  const register = async (email: string, password: string, confirm_password?: string, full_name?: string) => {
    setIsLoading(true)
    try {
      const res = await authApi.register(email, password, confirm_password, full_name)
      const userData = res.user || res.data?.user
      setUser(userData || GUEST_USER)
    } finally {
      setIsLoading(false)
    }
  }

  const logout = async () => {
    clearStoredTokens()
    await refreshUser()
    router.push('/dashboard')
  }

  return (
    <AuthContext.Provider
      value={{
        user: user || GUEST_USER,
        isAuthenticated: true,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
