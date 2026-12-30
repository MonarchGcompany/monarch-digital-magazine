import { useEffect } from 'react';
import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { EditorialContentProvider } from './context/EditorialContentContext';
import { PublicLayout } from './components/PublicLayout';
import { HomePage } from './pages/HomePage';
import { CurrentIssuePage } from './pages/CurrentIssuePage';
import { ArchivePage } from './pages/ArchivePage';
import { FeaturesPage } from './pages/FeaturesPage';
import { SectionPage } from './pages/SectionPage';
import { ArticlePage } from './pages/ArticlePage';
import { MagazineViewerPage } from './pages/MagazineViewerPage';
import { AdminPage } from './pages/AdminPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-5">
      <p className="text-xs uppercase tracking-[0.18em] text-[#967B4F]">404</p>
      <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#0B0B0B]">
        Página não encontrada
      </h1>
      <p className="text-sm sm:text-base text-[#66645E]">
        O endereço solicitado não está disponível nesta edição pública.
      </p>
      <Link
        to="/"
        className="inline-flex items-center justify-center min-h-[46px] px-7 bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] hover:bg-[#967B4F] transition-colors"
      >
        Ir para a Página Inicial
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <EditorialContentProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <ScrollToTop />
        <Routes>
          {/* Interactive full-viewport magazine flipbook route */}
          <Route path="/magazine/:slug" element={<MagazineViewerPage />} />

          {/* Completely isolated admin route (no public links anywhere) */}
          <Route path="/admin" element={<AdminPage />} />

          {/* Public Editorial Routes */}
          <Route
            path="/"
            element={
              <PublicLayout>
                <HomePage />
              </PublicLayout>
            }
          />
          <Route
            path="/current-issue"
            element={
              <PublicLayout>
                <CurrentIssuePage />
              </PublicLayout>
            }
          />
          <Route
            path="/archive"
            element={
              <PublicLayout>
                <ArchivePage />
              </PublicLayout>
            }
          />
          <Route
            path="/features"
            element={
              <PublicLayout>
                <FeaturesPage />
              </PublicLayout>
            }
          />
          <Route
            path="/section/:category"
            element={
              <PublicLayout>
                <SectionPage />
              </PublicLayout>
            }
          />
          <Route
            path="/article/:slug"
            element={
              <PublicLayout>
                <ArticlePage />
              </PublicLayout>
            }
          />
          <Route
            path="*"
            element={
              <PublicLayout>
                <NotFoundPage />
              </PublicLayout>
            }
          />
        </Routes>
      </BrowserRouter>
    </EditorialContentProvider>
  );
}
