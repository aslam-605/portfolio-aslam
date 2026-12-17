import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { AppLayout } from './components/layout/AppLayout'

const HomeScreen = lazy(() => import('./features/home/HomeScreen').then((m) => ({ default: m.HomeScreen })))
const ProjectDetailScreen = lazy(() => import('./features/projects/ProjectDetailScreen').then((m) => ({ default: m.ProjectDetailScreen })))
const AdminScreen = lazy(() => import('./features/admin/AdminScreen').then((m) => ({ default: m.AdminScreen })))
const NotFoundScreen = lazy(() => import('./features/foundation/NotFoundScreen').then((m) => ({ default: m.NotFoundScreen })))

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="loading-screen" aria-label="Loading"><span /></div>}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<HomeScreen />} />
            <Route path="projects/:slug" element={<ProjectDetailScreen />} />
            <Route path="admin" element={<AdminScreen />} />
            <Route path="404" element={<NotFoundScreen />} />
            <Route path="*" element={<Navigate replace to="/404" />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App
