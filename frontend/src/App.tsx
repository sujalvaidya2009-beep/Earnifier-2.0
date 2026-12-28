import { BrowserRouter, Navigate, Route, Routes } from 'react-router'

import { ProtectedRoute } from './components/ProtectedRoute'
import { AuthProvider, useAuth } from './hooks/useAuth'
import { MainLayout } from './layouts/MainLayout'
import { AboutPage } from './pages/AboutPage'
import { AdminPage } from './pages/AdminPage'
import { AiToolsPage } from './pages/AiToolsPage'
import { AssistantPage } from './pages/AssistantPage'
import { CropPage } from './pages/CropPage'
import { DashboardPage } from './pages/DashboardPage'
import { DiseasePage } from './pages/DiseasePage'
import { FertilizerPage } from './pages/FertilizerPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { HomePage } from './pages/HomePage'
import { HowItWorksPage } from './pages/HowItWorksPage'
import { InputMarketplacePage } from './pages/InputMarketplacePage'
import { LoginPage } from './pages/LoginPage'
import { MarketInsightsPage } from './pages/MarketInsightsPage'
import { PricePage } from './pages/PricePage'
import { ProduceMarketplacePage } from './pages/ProduceMarketplacePage'
import { ProfilePage } from './pages/ProfilePage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { SignupPage } from './pages/SignupPage'
import { SuppliersPage } from './pages/SuppliersPage'
import { WeatherPage } from './pages/WeatherPage'
import { LoadingState } from './components/StatusUI'

/** Shows Login Page first when signed out; shows HomePage once signed in. */
function EntryRoute() {
  const { user, loading } = useAuth()
  if (loading) return <LoadingState message="Loading..." />
  return user ? <HomePage /> : <LoginPage />
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route index element={<EntryRoute />} />
            <Route path="/home" element={<HomePage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/ai-tools" element={<AiToolsPage />} />
            <Route path="/ai-tools/crop" element={<CropPage />} />
            <Route path="/ai-tools/disease" element={<DiseasePage />} />
            <Route path="/ai-tools/price" element={<PricePage />} />
            <Route path="/ai-tools/fertilizer" element={<FertilizerPage />} />
            <Route path="/marketplace/inputs" element={<InputMarketplacePage />} />
            <Route path="/marketplace/produce" element={<ProduceMarketplacePage />} />
            <Route path="/suppliers" element={<SuppliersPage />} />
            <Route path="/market-insights" element={<MarketInsightsPage />} />
            <Route path="/weather" element={<WeatherPage />} />
            <Route path="/assistant" element={<AssistantPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={['farmer', 'buyer', 'supplier', 'admin']}>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
