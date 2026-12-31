import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import {
  BRAND_SIGNATURE,
  MAIN_NAV_ITEMS,
  MANDATORY_DISCLAIMER,
} from '../data/editorialData';
import { useEditorialContent } from '../context/EditorialContentContext';

interface PublicLayoutProps {
  children: ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  const { currentIssue: CURRENT_ISSUE } = useEditorialContent();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const footerTapCountRef = useRef(0);
  const footerTapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (footerTapTimerRef.current !== null) {
        window.clearTimeout(footerTapTimerRef.current);
      }
    };
  }, []);

  const handleFooterWordmarkTap = () => {
    if (footerTapTimerRef.current !== null) {
      window.clearTimeout(footerTapTimerRef.current);
    }
    footerTapCountRef.current += 1;
    if (footerTapCountRef.current >= 5) {
      footerTapCountRef.current = 0;
      footerTapTimerRef.current = null;
      navigate('/admin');
      return;
    }
    footerTapTimerRef.current = window.setTimeout(() => {
      footerTapCountRef.current = 0;
      footerTapTimerRef.current = null;
    }, 2500);
  };

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#0B0B0B]">
      {/* Mandatory fictional publication disclaimer — discreet, legible, compact on mobile */}
      <div
        role="note"
        aria-label="Aviso de publicação fictícia"
        className="w-full bg-[#0B0B0B] text-[#F7F5F0]/75 px-4 py-1 text-center border-b border-[#967B4F]/20"
      >
        <p className="text-[11px] tracking-[0.05em] sm:tracking-[0.1em] font-normal leading-snug">
          {MANDATORY_DISCLAIMER}
        </p>
      </div>

      {/* Editorial Header — sticky mobile bar stays compact (<15% viewport height) */}
      <header className="sticky top-0 z-40 bg-[#F7F5F0]/95 backdrop-blur-sm border-b border-[#0B0B0B]/10">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10">
          {/* Masthead row */}
          <div className="h-14 sm:h-16 lg:h-[74px] flex items-center justify-between gap-4">
            {/* Mobile drawer toggle */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menu editorial"
              aria-expanded={drawerOpen}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 -ml-2 text-[#0B0B0B] hover:text-[#967B4F] transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            </button>

            {/* Left editorial utility link (desktop) */}
            <div className="hidden lg:flex items-center w-44">
              <Link
                to="/current-issue"
                className="text-xs tracking-[0.14em] uppercase text-[#595751] hover:text-[#0B0B0B] transition-colors editorial-link whitespace-nowrap shrink-0"
              >
                {CURRENT_ISSUE.number}
              </Link>
            </div>

            {/* Wordmark (single typographic element, zero symbols) */}
            <Link
              to="/"
              aria-label="MONARCH Digital Magazine — Página inicial"
              className="font-serif text-[28px] sm:text-[34px] lg:text-[42px] font-medium tracking-[0.22em] text-[#0B0B0B] leading-none whitespace-nowrap shrink-0 pl-[0.22em] hover:text-[#967B4F] transition-colors"
            >
              MONARCH
            </Link>

            {/* Right primary CTA */}
            <div className="flex items-center justify-end lg:w-44">
              <Link
                to={`/magazine/${CURRENT_ISSUE.slug}`}
                className="inline-flex items-center justify-center min-h-[38px] sm:min-h-[40px] px-3 sm:px-4 text-xs font-medium tracking-[0.11em] uppercase border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#F7F5F0] transition-colors whitespace-nowrap shrink-0"
              >
                <span className="hidden sm:inline">Folhear Edição</span>
                <span className="sm:hidden">Edição</span>
              </Link>
            </div>
          </div>

          {/* Desktop Editorial Navigation Bar — exact 10 menu items */}
          <nav
            aria-label="Navegação principal"
            className="hidden lg:flex items-center justify-center gap-3 xl:gap-6 h-11 border-t border-[#0B0B0B]/10"
          >
            {MAIN_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.label}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `editorial-link text-[10.5px] xl:text-xs tracking-[0.1em] xl:tracking-[0.13em] uppercase whitespace-nowrap shrink-0 transition-colors py-1 ${
                    isActive
                      ? 'text-[#0B0B0B] font-semibold'
                      : 'text-[#595751] hover:text-[#0B0B0B]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu editorial MONARCH"
        >
          <div
            className="fixed inset-0 bg-[#0B0B0B]/55 transition-opacity"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-[min(340px,88vw)] bg-[#F7F5F0] text-[#0B0B0B] flex flex-col border-r border-[#0B0B0B]/15 shadow-2xl">
            <div className="flex items-center justify-between px-5 h-16 border-b border-[#0B0B0B]/10">
              <span className="font-serif text-2xl tracking-[0.22em] text-[#0B0B0B]">
                MONARCH
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Fechar menu"
                className="inline-flex items-center justify-center w-11 h-11 -mr-2 text-[#0B0B0B] hover:text-[#967B4F] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <nav
              aria-label="Menu móvel"
              className="flex-1 overflow-y-auto px-5 py-6"
            >
              <ul className="divide-y divide-[#0B0B0B]/10">
                {MAIN_NAV_ITEMS.map((item) => (
                  <li key={item.label}>
                    <NavLink
                      to={item.path}
                      end={item.path === '/'}
                      onClick={() => setDrawerOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center justify-between min-h-[48px] text-xs tracking-[0.18em] uppercase transition-colors ${
                          isActive
                            ? 'text-[#967B4F] font-semibold'
                            : 'text-[#0B0B0B] hover:text-[#967B4F]'
                        }`
                      }
                    >
                      <span>{item.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>

              <div className="mt-8 pt-6 border-t border-[#0B0B0B]/15 space-y-3">
                <Link
                  to={`/magazine/${CURRENT_ISSUE.slug}`}
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center justify-center w-full min-h-[46px] bg-[#0B0B0B] text-[#F7F5F0] text-xs tracking-[0.15em] uppercase font-medium hover:bg-[#967B4F] transition-colors"
                >
                  Folhear Edição 001
                </Link>
                <Link
                  to="/features"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center justify-center w-full min-h-[44px] border border-[#0B0B0B]/25 text-[#0B0B0B] text-xs tracking-[0.15em] uppercase hover:border-[#0B0B0B] transition-colors"
                >
                  Reportagens Especiais
                </Link>
              </div>
            </nav>

            <div className="px-5 py-4 border-t border-[#0B0B0B]/10 bg-[#EFECE5]">
              <p className="text-xs leading-relaxed text-[#595751]">
                {MANDATORY_DISCLAIMER}
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Institutional Public Footer — strictly NO link to /admin */}
      <footer className="bg-[#0B0B0B] text-[#F7F5F0] border-t border-[#967B4F]/30 mt-16 lg:mt-24">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12 pb-12 border-b border-[#F7F5F0]/15">
            {/* Brand statement */}
            <div className="md:col-span-5 space-y-4">
              <span
                onClick={handleFooterWordmarkTap}
                className="font-serif text-3xl sm:text-4xl tracking-[0.22em] text-[#F7F5F0] block select-none"
              >
                MONARCH
              </span>
              <p className="text-xs tracking-[0.16em] uppercase text-[#967B4F]">
                {BRAND_SIGNATURE}
              </p>
              <p className="text-sm leading-relaxed text-[#F7F5F0]/75 max-w-md">
                Revista digital fictícia dedicada à moda, luxo, negócios,
                sociedade, cultura e lifestyle dentro de um universo original de
                entretenimento e RPG.
              </p>
            </div>

            {/* Editorias */}
            <div className="md:col-span-4 space-y-4">
              <h2 className="font-sans text-xs tracking-[0.16em] uppercase text-[#F7F5F0]/75">
                Editorias
              </h2>
              <ul className="grid grid-cols-2 gap-y-2.5 gap-x-6 text-xs tracking-[0.12em] uppercase">
                {MAIN_NAV_ITEMS.filter((item) => item.category).map((item) => (
                  <li key={item.label}>
                    <Link
                      to={item.path}
                      className="text-[#F7F5F0]/80 hover:text-[#967B4F] transition-colors inline-block py-0.5"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Edição e Acervo */}
            <div className="md:col-span-3 space-y-4">
              <h2 className="font-sans text-xs tracking-[0.16em] uppercase text-[#F7F5F0]/75">
                Publicações
              </h2>
              <ul className="space-y-2.5 text-xs tracking-[0.12em] uppercase">
                <li>
                  <Link
                    to="/current-issue"
                    className="text-[#F7F5F0]/80 hover:text-[#967B4F] transition-colors inline-block py-0.5"
                  >
                    Edição Atual
                  </Link>
                </li>
                <li>
                  <Link
                    to={`/magazine/${CURRENT_ISSUE.slug}`}
                    className="text-[#F7F5F0]/80 hover:text-[#967B4F] transition-colors inline-block py-0.5"
                  >
                    Folhear Edição 001
                  </Link>
                </li>
                <li>
                  <Link
                    to="/features"
                    className="text-[#F7F5F0]/80 hover:text-[#967B4F] transition-colors inline-block py-0.5"
                  >
                    Reportagens Especiais
                  </Link>
                </li>
                <li>
                  <Link
                    to="/archive"
                    className="text-[#F7F5F0]/80 hover:text-[#967B4F] transition-colors inline-block py-0.5"
                  >
                    Acervo MONARCH
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs tracking-[0.08em] font-medium text-[#F7F5F0]">
              {MANDATORY_DISCLAIMER}
            </p>
            <p className="text-xs text-[#F7F5F0]/75 tabular-nums">
              © 2026 MONARCH Digital Magazine · Projeto Fictício
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
