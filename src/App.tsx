import { Routes, Route, Navigate } from 'react-router-dom'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { RequireProfile } from './components/auth/RequireProfile'
import { ProfileSetup } from './components/auth/ProfileSetup'
import { Toaster } from './components/ui'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import Subscriptions from './pages/Subscriptions'
import Groups from './pages/Groups'
import PaymentMethods from './pages/PaymentMethods'
import Settings from './pages/Settings'
import SignIn from './pages/SignIn'
import SignUp from './pages/SignUp'

function App() {
  return (
    <>
      <Routes>
        {/* Public routes */}
        <Route path="/landing" element={<Landing />} />
        <Route path="/sign-in" element={<SignIn />} />
        <Route path="/sign-up" element={<SignUp />} />
        
        {/* Profile setup route - protected but doesn't require complete profile */}
        <Route 
          path="/profile-setup" 
          element={
            <ProtectedRoute>
              <ProfileSetup />
            </ProtectedRoute>
          } 
        />
        
        {/* Protected routes */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute>
              <RequireProfile>
                <Layout>
                  <Dashboard />
                </Layout>
              </RequireProfile>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/subscriptions" 
          element={
            <ProtectedRoute>
              <RequireProfile>
                <Layout>
                  <Subscriptions />
                </Layout>
              </RequireProfile>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/groups" 
          element={
            <ProtectedRoute>
              <RequireProfile>
                <Layout>
                  <Groups />
                </Layout>
              </RequireProfile>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/payment-methods" 
          element={
            <ProtectedRoute>
              <RequireProfile>
                <Layout>
                  <PaymentMethods />
                </Layout>
              </RequireProfile>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/settings" 
          element={
            <ProtectedRoute>
              <RequireProfile>
                <Layout>
                  <Settings />
                </Layout>
              </RequireProfile>
            </ProtectedRoute>
          } 
        />
        
        {/* Catch all route - redirect to dashboard */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      <Toaster />
    </>
  )
}

export default App