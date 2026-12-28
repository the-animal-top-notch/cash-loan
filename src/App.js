import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import DashboardRoute from './pages/DashboardRoute';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminForgotPasswordPage from './pages/admin/AdminForgotPasswordPage';
import AdminRoute from './pages/admin/AdminRoute';
import InfoPage from './pages/InfoPage';
import WhatsAppButton from './components/WhatsAppButton';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/dashboard" element={<DashboardRoute />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin/forgot-password" element={<AdminForgotPasswordPage />} />
        <Route path="/admin/dashboard" element={<AdminRoute />} />
        <Route path="/about-us" element={<InfoPage pageKey="about-us" />} />
        <Route path="/our-mission" element={<InfoPage pageKey="our-mission" />} />
        <Route path="/contact" element={<InfoPage pageKey="contact" />} />
        <Route path="/careers" element={<InfoPage pageKey="careers" />} />
        <Route path="/privacy-policy" element={<InfoPage pageKey="privacy-policy" />} />
        <Route path="/terms-of-service" element={<InfoPage pageKey="terms-of-service" />} />
        <Route path="/regulatory-status" element={<InfoPage pageKey="regulatory-status" />} />
        <Route path="/complaints" element={<InfoPage pageKey="complaints" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <WhatsAppButton />
    </BrowserRouter>
  );
}

export default App;
