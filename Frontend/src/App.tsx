import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { useThemeStore } from './store/themeStore'
import ProtectedRoute from './components/layout/ProtectedRoute'
import Landing from './pages/Landing' // eager: it is the entry point for most visitors
const AppLayout = lazy(() => import('./components/layout/AppLayout'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Journal = lazy(() => import('./pages/Journal'))
const Analytics = lazy(() => import('./pages/Analytics'))
const Watchlist = lazy(() => import('./pages/Watchlist'))
const Rules = lazy(() => import('./pages/Rules'))
const Settings = lazy(() => import('./pages/Settings'))

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 2 * 60 * 1000, refetchOnWindowFocus: false } } })

export default function App() {
  const { theme } = useThemeStore()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Suspense fallback={<div className="min-h-screen" style={{ background: 'var(--bg)' }} />}>
        <Routes>
          <Route path="/"         element={<Landing />} />
          <Route path="/login"    element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="journal"   element={<Journal />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="watchlist" element={<Watchlist />} />
              <Route path="rules"     element={<Rules />} />
              <Route path="settings"  element={<Settings />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--card)', color: 'var(--text)', border: '1px solid var(--border2)',
            borderRadius: 12, fontSize: 13.5, fontFamily: "\"Geist Variable\", system-ui, sans-serif", boxShadow: 'var(--shadow)',
          },
        }}
      />
    </QueryClientProvider>
  )
}
