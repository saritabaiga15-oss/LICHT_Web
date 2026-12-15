import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { MobileBottomNav } from './components/layout/MobileBottomNav';

import { Home } from './pages/Home';
import { About } from './pages/About';
import { Services } from './pages/Services';
import { CareRecruitment } from './pages/CareRecruitment';
import { HealthcareRecruitment } from './pages/HealthcareRecruitment';
import { Candidates } from './pages/Candidates';
import { Opportunities } from './pages/Opportunities';
import { OpportunityDetail } from './pages/OpportunityDetail';
import { SubmitCV } from './pages/SubmitCV';
import { Contact } from './pages/Contact';
import { FindEmployee } from './pages/FindEmployee';
import { PrivacyPolicy } from './pages/PrivacyPolicy';
import { CookiePolicy } from './pages/CookiePolicy';
import { Terms } from './pages/Terms';
import { NotFound } from './pages/NotFound';
import { Login } from './pages/Login';
import { ForgotPassword } from './pages/ForgotPassword';
import { SignUp } from './pages/SignUp';
import { KingsChatCallback } from './pages/KingsChatCallback';
import { Profile } from './pages/Profile';
import { EmployerLanding } from './pages/EmployerLanding';
import { EmployerLogin } from './pages/EmployerLogin';
import { AdminPortal } from './pages/AdminPortal';
import { AuthProvider } from './context/AuthContext';
import { EmployerProvider } from './context/EmployerContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

const RootRoute: React.FC = () => {
  const { search, hash } = useLocation();
  const q = new URLSearchParams(search);
  const h = new URLSearchParams(hash.replace(/^#/, ''));
  const hasCredential = Boolean(
    q.get('code') || h.get('code') ||
    q.get('token') || h.get('token') ||
    q.get('accessToken') || h.get('accessToken')
  );
  const origin = q.get('origin') || h.get('origin') || '';
  if (hasCredential && origin.startsWith('licht_kc_')) {
    return <KingsChatCallback />;
  }
  return <Home />;
};

const AppShell: React.FC = () => {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');

  return (
    <div className="site-wrapper">
      {!isAdmin && <Navbar />}
      <main id="main-content" tabIndex={-1}>
        <ErrorBoundary resetKey={pathname}>
        <Routes>
          <Route path="/" element={<RootRoute />} />
          <Route path="/about" element={<About />} />
          <Route path="/services" element={<Services />} />
          <Route path="/services/care-homes" element={<CareRecruitment />} />
          <Route path="/services/healthcare" element={<HealthcareRecruitment />} />
          <Route path="/services/corporate" element={<Navigate to="/services" replace />} />
          <Route path="/employer" element={<EmployerLanding />} />
          <Route path="/employers" element={<EmployerLanding />} />
          <Route path="/employer/login" element={<EmployerLogin />} />
          <Route path="/employers/login" element={<EmployerLogin />} />
          <Route path="/employer/signup" element={<EmployerLogin initialTab="register" />} />
          <Route path="/employer/register" element={<EmployerLogin initialTab="register" />} />
          <Route path="/employers/register" element={<EmployerLogin initialTab="register" />} />
          <Route path="/employer/request-staff" element={<EmployerLanding />} />
          <Route path="/employers/request-staff" element={<EmployerLanding />} />
          <Route path="/employer/post-job" element={<EmployerLanding initialSection="post-job" />} />
          <Route path="/employers/post-job" element={<EmployerLanding initialSection="post-job" />} />
          <Route path="/post-a-job" element={<Navigate to="/employers/post-job" replace />} />
          <Route path="/candidates" element={<Candidates />} />
          <Route path="/opportunities" element={<Opportunities />} />
          <Route path="/opportunities/:id" element={<OpportunityDetail />} />
          <Route path="/submit-cv" element={<SubmitCV />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/find-an-employee" element={<FindEmployee />} />
          <Route path="/login" element={<Login />} />
          <Route path="/kingschat/callback" element={<KingsChatCallback />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/admin" element={<AdminPortal />} />
          <Route path="/admin/*" element={<AdminPortal />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/cookie-policy" element={<CookiePolicy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </ErrorBoundary>
      </main>
      {!isAdmin && <Footer />}
      {!isAdmin && <MobileBottomNav />}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <EmployerProvider>
        <BrowserRouter>
          <ScrollToTop />
          <AppShell />
        </BrowserRouter>
      </EmployerProvider>
    </AuthProvider>
  );
};

export default App;
