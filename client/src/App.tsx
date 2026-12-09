import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LoginPage } from './features/auth/LoginPage';
import { FirstAccessPage } from './features/auth/FirstAccessPage';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { MasterPage } from './features/master/MasterPage';
import { SchedulePage } from './features/schedule/SchedulePage';
import { PastoralPage } from './features/pastoral/PastoralPage';
import { SermonsPage } from './features/sermons/SermonsPage';
import { FinancePage } from './features/finance/FinancePage';
import { WorshipPage } from './features/worship/WorshipPage';
import type { SystemRole } from './types/auth';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function RoleRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: SystemRole[];
  children: ReactNode;
}) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return allowedRoles.includes(user.role) ? children : <Navigate to="/dashboard/agenda" replace />;
}
export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/primeiro-acesso" element={<FirstAccessPage />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="agenda" replace />} />
            <Route path="agenda" element={<SchedulePage />} />
            <Route
              path="master"
              element={
                <RoleRoute allowedRoles={['MASTER']}>
                  <MasterPage />
                </RoleRoute>
              }
            />
            <Route
              path="pastoral"
              element={
                <RoleRoute allowedRoles={['MASTER', 'ADMIN']}>
                  <PastoralPage />
                </RoleRoute>
              }
            />
            <Route
              path="sermoes"
              element={
                <RoleRoute allowedRoles={['MASTER', 'ADMIN', 'OFICIAIS', 'SECRETARIADO']}>
                  <SermonsPage />
                </RoleRoute>
              }
            />
            <Route
              path="financeiro"
              element={
                <RoleRoute allowedRoles={['MASTER', 'ADMIN', 'FINANCEIRO']}>
                  <FinancePage />
                </RoleRoute>
              }
            />
            <Route path="louvor" element={<WorshipPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;