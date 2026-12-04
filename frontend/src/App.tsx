import { lazy, Suspense } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider, type UserRole } from './features/auth'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './lib/query-client'
import { AppRoutes } from './routes/AppRoutes'
import { AdminDepartmentProvider } from './features/departments'
import { ToastProvider } from './components/ui'

const ReactQueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import('@tanstack/react-query-devtools').then((m) => ({
        default: m.ReactQueryDevtools,
      })),
    )
  : null

export interface AppProps {
  isAuthenticated?: boolean
  role?: UserRole
}

function App({ isAuthenticated, role }: AppProps) {
  const hasOverride = isAuthenticated !== undefined
  return (
    <AuthProvider restoreSession={!hasOverride}>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AdminDepartmentProvider>
            <BrowserRouter>
              <AppRoutes isAuthenticated={isAuthenticated} role={role} />
            </BrowserRouter>
            {ReactQueryDevtools ? (
              <Suspense fallback={null}>
                <ReactQueryDevtools initialIsOpen={false} />
              </Suspense>
            ) : null}
          </AdminDepartmentProvider>
        </ToastProvider>
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App
