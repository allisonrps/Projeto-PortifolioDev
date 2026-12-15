import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import LandingPage from './pages/Landing/Landing';
import NicheLandingPage from './pages/Landing/NicheLandingPage';
import SeoManager from './components/seo/SeoManager';
import { NICHE_SEO_PAGES } from './data/seoNiches';
import './styles/global.css';

const AppLayout = lazy(() => import('./components/layout/AppLayout'));
const LoginPage = lazy(() => import('./pages/Login/Login'));
const DashboardPage = lazy(() => import('./pages/Dashboard/Dashboard'));
const StudentsPage = lazy(() => import('./pages/Students/Students'));
const StudentDetailPage = lazy(() => import('./pages/Students/StudentDetail'));
const ClassesPage = lazy(() => import('./pages/Classes/Classes'));
const ClassDetailPage = lazy(() => import('./pages/Classes/ClassDetail'));
const SubjectsPage = lazy(() => import('./pages/Subjects/Subjects'));
const SchedulePage = lazy(() => import('./pages/Schedule/Schedule'));
const SettingsPage = lazy(() => import('./pages/Settings/Settings'));
const FinancePage = lazy(() => import('./pages/Finance/Finance'));
const ActivityTemplatesPage = lazy(() => import('./pages/ActivityTemplates/ActivityTemplates'));
const PublicQuizPage = lazy(() => import('./pages/PublicQuiz/PublicQuiz'));
const StatisticsPage = lazy(() => import('./pages/Statistics/Statistics'));
const PublicSheetPage = lazy(() => import('./pages/PublicSheet/PublicSheet'));
const StudentPortalPage = lazy(() => import('./pages/StudentPortal/StudentPortal'));
const AdminPage = lazy(() => import('./pages/Admin/Admin'));

function AdminRoute() {
  const { professor } = useAuth();
  if (!professor?.isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }
  return <AdminPage />;
}

export default function App() {
  return (
    <BrowserRouter>
      <SeoManager />
      <AuthProvider>
        <ThemeProvider>
          <Toaster position="top-right" toastOptions={{
            style: { background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '12px' }
          }} />
          <Suspense fallback={null}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              {NICHE_SEO_PAGES.map(niche => (
                <Route
                  key={niche.slug}
                  path={`/${niche.slug}`}
                  element={<NicheLandingPage fixedSlug={niche.slug} />}
                />
              ))}
              <Route path="/login" element={<LoginPage />} />
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/statistics" element={<StatisticsPage />} />
                <Route path="/students" element={<StudentsPage />} />
                <Route path="/students/:id" element={<StudentDetailPage />} />
                <Route path="/classes" element={<ClassesPage />} />
                <Route path="/classes/:id" element={<ClassDetailPage />} />
                <Route path="/subjects" element={<SubjectsPage />} />
                <Route path="/schedule" element={<SchedulePage />} />
                <Route path="/finance" element={<FinancePage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/activities" element={<ActivityTemplatesPage />} />
                <Route path="/ops/aura-vault-7x" element={<AdminRoute />} />
              </Route>
              <Route path="/quiz/:activityId" element={<PublicQuizPage />} />
              <Route path="/sheet/:id" element={<PublicSheetPage />} />
              <Route path="/student-portal/:studentId" element={<StudentPortalPage />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Suspense>
        </ThemeProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
