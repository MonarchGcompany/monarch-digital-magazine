import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  BookOpen,
  Calendar,
  ClipboardCheck,
  Eye,
  FileText,
  Image as ImageIcon,
  Instagram,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Palette,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import {
  auth,
  firebaseInitError,
  getFirebaseAuthErrorMessage,
  isFirebaseConfigured,
  missingFirebaseKeys,
} from '../lib/firebase';
import {
  fetchDashboardMetrics,
  listAllArticles,
  listAllEditions,
  listMediaItems,
  verifyActiveAdmin,
} from '../lib/cmsService';
import type {
  CmsArticle,
  CmsEdition,
  CmsMediaItem,
  DashboardMetrics,
} from '../types/admin';
import {
  AdminDashboard,
  type AdminTabId,
} from '../components/admin/AdminDashboard';
import { EditionsModule } from '../components/admin/EditionsModule';
import { PageManagerModule } from '../components/admin/PageManagerModule';
import { ArticlesModule } from '../components/admin/ArticlesModule';
import { MediaLibraryModule } from '../components/admin/MediaLibraryModule';
import { CoverStudioModule } from '../components/admin/CoverStudioModule';
import { PrivatePreviewModule } from '../components/admin/PrivatePreviewModule';
import { PublishingCenterModule } from '../components/admin/PublishingCenterModule';
import { AiEditorialStudioModule } from '../components/admin/AiEditorialStudioModule';
import { VisualStudioModule } from '../components/admin/VisualStudioModule';
import { EditorialCalendarModule } from '../components/admin/EditorialCalendarModule';
import { AuditLaunchModule } from '../components/admin/AuditLaunchModule';

const NAV_ITEMS: Array<{
  id: AdminTabId;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Painel', icon: LayoutDashboard },
  { id: 'editions', label: 'Edições', icon: BookOpen },
  { id: 'pages', label: 'Páginas', icon: Layers },
  { id: 'articles', label: 'Matérias', icon: FileText },
  { id: 'media', label: 'Fotos / Mídia', icon: ImageIcon },
  { id: 'cover-studio', label: 'Capas', icon: Palette },
  { id: 'preview', label: 'Prévia', icon: Eye },
  { id: 'publishing', label: 'Publicação', icon: Send },
  { id: 'ai-studio', label: 'Estúdio de Texto', icon: Sparkles },
  { id: 'visual-studio', label: 'Artes / Instagram', icon: Instagram },
  { id: 'calendar', label: 'Calendário', icon: Calendar },
  { id: 'audit', label: 'Auditoria e Checklist', icon: ClipboardCheck },
];

export function AdminPage() {
  const [user, setUser] = useState<User | null>(null);
  const [adminStatus, setAdminStatus] = useState<
    'checking' | 'authorized' | 'denied'
  >('checking');
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured || !auth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTabId>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedEditionId, setSelectedEditionId] = useState('');

  // Real Firestore data
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [editions, setEditions] = useState<CmsEdition[]>([]);
  const [articles, setArticles] = useState<CmsArticle[]>([]);
  const [mediaItems, setMediaItems] = useState<CmsMediaItem[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const loadWorkspaceData = useCallback(async () => {
    setDataLoading(true);
    setDataError(null);
    try {
      const [m, edList, artList, medList] = await Promise.all([
        fetchDashboardMetrics(),
        listAllEditions(),
        listAllArticles(),
        listMediaItems(),
      ]);
      setMetrics(m);
      setEditions(edList);
      setArticles(artList);
      setMediaItems(medList);
      setSelectedEditionId((prev) =>
        prev && edList.some((e) => e.id === prev) ? prev : edList[0]?.id ?? ''
      );
    } catch (err) {
      setDataError(
        err instanceof Error
          ? err.message
          : 'Erro ao consultar coleções do Firestore. Verifique se firestore.rules foi publicado.'
      );
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(
      auth,
      (nextUser) => {
        setUser(nextUser);
        setAuthReady(true);
        if (!nextUser) {
          setAdminStatus('denied');
          setMetrics(null);
          setEditions([]);
          setArticles([]);
          setMediaItems([]);
          return;
        }

        setAdminStatus('checking');
        void verifyActiveAdmin(nextUser.uid)
          .then((result) => {
            if (result.isAdmin) {
              setAdminStatus('authorized');
              void loadWorkspaceData();
            } else {
              setAdminStatus('denied');
            }
          })
          .catch(() => {
            setAdminStatus('denied');
          });
      },
      () => {
        setAuthReady(true);
        setAdminStatus('denied');
      }
    );

    return () => unsubscribe();
  }, [loadWorkspaceData]);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!auth) return;
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage('Informe seu e-mail e senha autorizados.');
      return;
    }

    setSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword('');
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : undefined;
      setErrorMessage(getFirebaseAuthErrorMessage(code));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      setActiveTab('dashboard');
      setDrawerOpen(false);
    } catch {
      setErrorMessage('Não foi possível encerrar a sessão agora.');
    }
  };

  const navigateTab = (tab: AdminTabId) => {
    setActiveTab(tab);
    setDrawerOpen(false);
  };

  // State 1: Firebase env variables are not configured yet
  if (!isFirebaseConfigured || firebaseInitError || !auth) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] text-[#0B0B0B] flex flex-col">
        <header className="h-16 px-5 sm:px-8 flex items-center justify-between border-b border-[#0B0B0B]/12 bg-[#FFFFFF]">
          <span className="font-serif text-2xl tracking-[0.2em]">MONARCH</span>
          <span className="text-[11px] uppercase tracking-[0.16em] text-[#66645E]">
            Administração Privada
          </span>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-14">
          <div className="max-w-xl w-full bg-[#FFFFFF] border border-[#0B0B0B]/12 p-7 sm:p-10 space-y-6">
            <div className="w-11 h-11 border border-[#967B4F]/50 flex items-center justify-center text-[#967B4F]">
              <ShieldAlert className="w-5 h-5" strokeWidth={1.5} />
            </div>

            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#967B4F]">
                Firebase Necessário
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
                Conecte o Firebase para acessar o painel
              </h1>
            </div>

            <p className="text-sm sm:text-base leading-relaxed text-[#66645E]">
              Nenhum dado administrativo é exibido sem conexão ativa ao Firebase
              Authentication e verificação da coleção <code>admins/&#123;uid&#125;</code>{' '}
              (<code>active: true</code>) no Firestore.
            </p>

            {firebaseInitError ? (
              <div className="p-4 bg-[#EFECE5] border border-[#7A3528]/25 text-sm text-[#7A3528]">
                {firebaseInitError}
              </div>
            ) : (
              <div className="p-4 bg-[#EFECE5] border border-[#0B0B0B]/10 space-y-2">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#0B0B0B] font-medium">
                  Variáveis pendentes
                </p>
                <ul className="space-y-1 text-xs font-mono text-[#66645E]">
                  {missingFirebaseKeys.map((key) => (
                    <li key={key}>{key}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-xs leading-relaxed text-[#66645E]">
              Configure as variáveis no ambiente, ative o login{' '}
              <strong>E-mail/Senha</strong> no Firebase Authentication, aplique
              as regras de <code>firestore.rules</code> e cadastre seu documento{' '}
              <code>admins/&#123;uid&#125;</code> com <code>active: true</code>.
            </p>

            <div className="pt-2 border-t border-[#0B0B0B]/10">
              <Link
                to="/"
                className="inline-flex items-center justify-center min-h-[44px] px-6 border border-[#0B0B0B] text-xs uppercase tracking-[0.14em] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#F7F5F0] transition-colors"
              >
                Retornar à Revista Pública
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // State 2: Auth initializing
  if (!authReady || (user && adminStatus === 'checking')) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center px-4">
        <p className="text-xs uppercase tracking-[0.2em] text-[#66645E]">
          Verificando credenciais editoriais...
        </p>
      </div>
    );
  }

  // State 3: Unauthenticated login form
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] text-[#0B0B0B] flex flex-col">
        <header className="h-16 px-5 sm:px-8 flex items-center justify-between border-b border-[#0B0B0B]/12 bg-[#FFFFFF]">
          <span className="font-serif text-2xl tracking-[0.2em]">MONARCH</span>
          <span className="text-[11px] uppercase tracking-[0.16em] text-[#66645E]">
            Acesso Restrito
          </span>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-14">
          <form
            onSubmit={(e) => void handleLogin(e)}
            className="max-w-md w-full bg-[#FFFFFF] border border-[#0B0B0B]/12 p-7 sm:p-10 space-y-6"
            noValidate
          >
            <div className="space-y-2 text-center">
              <div className="w-10 h-10 mx-auto border border-[#967B4F]/50 flex items-center justify-center text-[#967B4F] mb-3">
                <Lock className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#967B4F]">
                Controle Editorial
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B0B0B]">
                Painel MONARCH
              </h1>
              <p className="text-sm text-[#66645E]">
                Acesso exclusivo para administradores cadastrados em{' '}
                <code>admins/&#123;uid&#125;</code>.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="p-3.5 bg-[#EFECE5] border border-[#7A3528]/30 text-xs text-[#7A3528] leading-relaxed"
              >
                {errorMessage}
              </div>
            )}

            <div className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-[11px] uppercase tracking-[0.14em] text-[#66645E]">
                  E-mail autorizado
                </span>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[11px] uppercase tracking-[0.14em] text-[#66645E]">
                  Senha
                </span>
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 bg-[#F7F5F0] border border-[#0B0B0B]/20 text-sm focus:border-[#967B4F] focus:outline-none"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#967B4F] disabled:opacity-55 transition-colors cursor-pointer"
            >
              {submitting ? 'Autenticando...' : 'Entrar no Painel'}
            </button>

            <div className="pt-2 text-center border-t border-[#0B0B0B]/10">
              <Link
                to="/"
                className="text-xs uppercase tracking-[0.12em] text-[#66645E] hover:text-[#0B0B0B]"
              >
                Voltar à revista pública
              </Link>
            </div>
          </form>
        </main>
      </div>
    );
  }

  // State 4: Authenticated, but NOT listed in admins/{uid} with active == true
  if (adminStatus === 'denied') {
    return (
      <div className="min-h-screen bg-[#F7F5F0] text-[#0B0B0B] flex items-center justify-center px-4 py-14">
        <div className="max-w-md w-full bg-[#FFFFFF] border border-[#0B0B0B]/12 p-8 text-center space-y-5">
          <div className="w-11 h-11 mx-auto border border-[#7A3528]/40 flex items-center justify-center text-[#7A3528]">
            <ShieldAlert className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <h1 className="font-serif text-3xl font-medium">
            Acesso não autorizado
          </h1>
          <p className="text-sm text-[#66645E] leading-relaxed">
            A conta <strong>{user.email}</strong> não possui permissão ativa na
            coleção <code>admins/&#123;uid&#125;</code> do Firestore.
          </p>
          <p className="text-xs font-mono text-[#66645E] bg-[#EFECE5] p-2.5 break-all">
            UID: {user.uid}
          </p>
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="min-h-[44px] w-full bg-[#0B0B0B] text-[#F7F5F0] text-xs uppercase tracking-[0.14em] hover:bg-[#967B4F] cursor-pointer"
            >
              Sair da Conta
            </button>
            <Link
              to="/"
              className="inline-flex items-center justify-center min-h-[44px] w-full border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.14em] hover:border-[#0B0B0B]"
            >
              Ir para o Site Público
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // State 5: Authorized active administrator workspace (Mobile Drawer + Desktop Sidebar)
  const actor = {
    uid: user.uid,
    email: user.email ?? '',
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#0B0B0B] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 h-16 px-4 sm:px-6 flex items-center justify-between gap-3 border-b border-[#0B0B0B]/12 bg-[#FFFFFF]">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Abrir menu administrativo"
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 -ml-2 text-[#0B0B0B] hover:text-[#967B4F] cursor-pointer"
          >
            <Menu className="w-5 h-5" strokeWidth={1.5} />
          </button>
          <span className="font-serif text-xl sm:text-2xl tracking-[0.2em] shrink-0">
            MONARCH
          </span>
          <span className="h-4 w-px bg-[#0B0B0B]/20 hidden sm:block" />
          <span className="text-[11px] uppercase tracking-[0.14em] text-[#967B4F] hidden sm:block truncate">
            Controle Editorial
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="text-xs text-[#66645E] hidden md:inline truncate max-w-[200px]">
            {user.email}
          </span>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 border border-[#0B0B0B]/25 text-xs uppercase tracking-[0.12em] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#F7F5F0] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu administrativo"
        >
          <div
            className="fixed inset-0 bg-[#0B0B0B]/55"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-[min(300px,86vw)] bg-[#F7F5F0] border-r border-[#0B0B0B]/15 flex flex-col shadow-2xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#0B0B0B]/12">
              <span className="font-serif text-xl tracking-[0.2em]">
                MONARCH
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Fechar menu"
                className="w-10 h-10 -mr-2 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTab(item.id)}
                    className={`w-full flex items-center gap-3 min-h-[46px] px-3.5 text-left text-xs uppercase tracking-[0.13em] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0B0B0B] text-[#F7F5F0]'
                        : 'text-[#0B0B0B] hover:bg-[#EFECE5]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#0B0B0B]/12 bg-[#EFECE5] text-[11px] text-[#66645E] space-y-2">
              <p className="truncate">{user.email}</p>
              <Link
                to="/"
                className="block text-[#0B0B0B] uppercase tracking-[0.12em] underline"
              >
                Abrir site público
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* Main Layout: Desktop Sidebar + Content */}
      <div className="flex-1 flex max-w-[1440px] w-full mx-auto">
        <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-[#0B0B0B]/12 bg-[#FFFFFF] p-4 space-y-1">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#66645E] px-3 pb-2 pt-1">
            Módulos
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-3 min-h-[44px] px-3.5 text-left text-xs uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B0B0B] text-[#F7F5F0]'
                    : 'text-[#66645E] hover:bg-[#EFECE5] hover:text-[#0B0B0B]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="mt-auto pt-6 border-t border-[#0B0B0B]/10">
            <Link
              to="/"
              className="flex items-center justify-center min-h-[42px] px-3 border border-[#0B0B0B]/20 text-[11px] uppercase tracking-[0.12em] text-[#0B0B0B] hover:border-[#0B0B0B]"
            >
              Ver Revista Pública
            </Link>
          </div>
        </aside>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-10 space-y-6">
          {dataError && (
            <div
              role="alert"
              className="p-4 bg-[#EFECE5] border border-[#7A3528]/35 text-xs text-[#7A3528]"
            >
              {dataError}
            </div>
          )}

          {activeTab === 'dashboard' && (
            <AdminDashboard
              metrics={metrics}
              loading={dataLoading}
              onRefresh={() => void loadWorkspaceData()}
              onNavigate={navigateTab}
            />
          )}

          {activeTab === 'editions' && (
            <EditionsModule
              editions={editions}
              articles={articles}
              mediaItems={mediaItems}
              actor={actor}
              onReload={loadWorkspaceData}
              onOpenPreview={(id) => {
                setSelectedEditionId(id);
                setActiveTab('preview');
              }}
              onOpenPages={(id) => {
                setSelectedEditionId(id);
                setActiveTab('pages');
              }}
            />
          )}

          {activeTab === 'pages' && (
            <PageManagerModule
              editions={editions}
              mediaItems={mediaItems}
              selectedEditionId={selectedEditionId}
              onSelectEdition={setSelectedEditionId}
            />
          )}

          {activeTab === 'articles' && (
            <ArticlesModule
              articles={articles}
              editions={editions}
              mediaItems={mediaItems}
              actor={actor}
              onReload={loadWorkspaceData}
            />
          )}

          {activeTab === 'media' && (
            <MediaLibraryModule
              mediaItems={mediaItems}
              actor={actor}
              onReload={loadWorkspaceData}
            />
          )}

          {activeTab === 'cover-studio' && (
            <CoverStudioModule
              editions={editions}
              mediaItems={mediaItems}
              selectedEditionId={selectedEditionId}
              onSelectEdition={setSelectedEditionId}
              actor={actor}
              onReload={loadWorkspaceData}
            />
          )}

          {activeTab === 'preview' && (
            <PrivatePreviewModule
              editions={editions}
              articles={articles}
              selectedEditionId={selectedEditionId}
              onSelectEdition={setSelectedEditionId}
            />
          )}

          {activeTab === 'publishing' && (
            <PublishingCenterModule
              editions={editions}
              selectedEditionId={selectedEditionId}
              onSelectEdition={setSelectedEditionId}
              actor={actor}
              onReload={loadWorkspaceData}
            />
          )}

          {activeTab === 'ai-studio' && (
            <AiEditorialStudioModule
              editions={editions}
              mediaItems={mediaItems}
              actor={actor}
              onReloadGlobal={loadWorkspaceData}
            />
          )}

          {activeTab === 'visual-studio' && (
            <VisualStudioModule
              editions={editions}
              articles={articles}
              mediaItems={mediaItems}
              actor={actor}
            />
          )}

          {activeTab === 'calendar' && (
            <EditorialCalendarModule
              editions={editions}
              actor={actor}
            />
          )}

          {activeTab === 'audit' && (
            <AuditLaunchModule
              editions={editions}
              actor={actor}
            />
          )}
        </main>
      </div>
    </div>
  );
}
