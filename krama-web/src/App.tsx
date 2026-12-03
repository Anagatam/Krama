import React, { Component, ErrorInfo, ReactNode, Suspense, lazy, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { HomeSections } from './components/HomeSections';
import { Navbar } from './components/Navbar';
import { AppView, AuthSession } from './data/kramaData';
import { safeFetchJson } from './data/kramaSandboxApi';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class PortalErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Krama UI boundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[65vh] flex items-center justify-center px-6 bg-[#FFFFFF]">
          <div className="max-w-md w-full rounded-2xl border border-black/10 bg-[#FAFAFC] p-6 text-center shadow-sm space-y-3">
            <div className="font-mono text-xs uppercase tracking-wider text-rose-600 font-semibold">
              Workspace Load Error
            </div>
            <p className="text-sm text-slate-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-medium hover:bg-black cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const DashboardApp = lazy(() =>
  import('./pages/DashboardApp').then((m) => ({ default: m.DashboardApp }))
);
const AuthPage = lazy(() =>
  import('./pages/PublicPages').then((m) => ({ default: m.AuthPage }))
);
const DocumentationPage = lazy(() =>
  import('./pages/PublicPages').then((m) => ({ default: m.DocumentationPage }))
);
const PricingPage = lazy(() =>
  import('./pages/PublicPages').then((m) => ({ default: m.PricingPage }))
);
const ResearchPage = lazy(() =>
  import('./pages/PublicPages').then((m) => ({ default: m.ResearchPage }))
);
const ApiReferencePage = lazy(() =>
  import('./pages/ExtraPages').then((m) => ({ default: m.ApiReferencePage }))
);
const BenchmarksPage = lazy(() =>
  import('./pages/ExtraPages').then((m) => ({ default: m.BenchmarksPage }))
);
const CompanyPage = lazy(() =>
  import('./pages/ExtraPages').then((m) => ({ default: m.CompanyPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ExtraPages').then((m) => ({ default: m.ContactPage }))
);
const EnterprisePage = lazy(() =>
  import('./pages/ExtraPages').then((m) => ({ default: m.EnterprisePage }))
);
const LegalSecurityPage = lazy(() =>
  import('./pages/ExtraPages').then((m) => ({ default: m.LegalSecurityPage }))
);
const ModelsPage = lazy(() =>
  import('./pages/ExtraPages').then((m) => ({ default: m.ModelsPage }))
);
const ReleasesPage = lazy(() =>
  import('./pages/ExtraPages').then((m) => ({ default: m.ReleasesPage }))
);
const SolutionsPage = lazy(() =>
  import('./pages/ExtraPages').then((m) => ({ default: m.SolutionsPage }))
);

const VIEW_TITLES: Record<AppView, string> = {
  home: 'Krama — Institutional Time-Series Forecasting & Conformal SaaS',
  app: 'Krama — Developer API Portal',
  pricing: 'Krama — Pricing & Enterprise Plans',
  docs: 'Krama — Documentation & SDK Guides',
  api: 'Krama — REST API Reference',
  research: 'Krama — Research & Architecture',
  models: 'Krama — Forecasting Engines',
  benchmarks: 'Krama — Benchmarks & Evaluation',
  releases: 'Krama — Releases & Changelog',
  solutions: 'Krama — Industry Solutions',
  company: 'Krama — Company & Team',
  contact: 'Krama — Contact Sales & Engineering',
  enterprise: 'Krama — Enterprise VPC & Security',
  privacy: 'Krama — Privacy Policy',
  terms: 'Krama — Terms of Service',
  security: 'Krama — Security Architecture',
  signin: 'Krama — Sign In',
  signup: 'Krama — Create Account & API Key',
};

const PageLoader: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center bg-[#FFFFFF]">
    <div className="flex items-center gap-2.5 font-mono text-xs text-slate-500">
      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
      <span>Loading Krama workspace…</span>
    </div>
  </div>
);

const STORAGE_KEY = 'krama_saas_session_v1';
const SUBPAGE_VIEWS = new Set<AppView>([
  'pricing',
  'docs',
  'api',
  'research',
  'models',
  'benchmarks',
  'releases',
  'solutions',
  'company',
  'contact',
  'enterprise',
  'privacy',
  'terms',
  'security',
  'signin',
  'signup',
]);

const HOME_ANCHORS = new Set(['home', 'hero-demo', 'platform', 'solutions', 'resources', 'company', 'footer']);

interface ParsedRoute {
  view: AppView;
  focus: string | null;
  section: string | null;
}

const resolveHashRoute = (): ParsedRoute => {
  const hashRaw = window.location.hash.replace(/^#/, '');
  const pathRaw = window.location.pathname.replace(/^\/+|\/+$/g, '');
  const raw = hashRaw || (pathRaw && pathRaw !== 'index.html' ? pathRaw : '');
  if (!raw) return { view: 'home', focus: null, section: null };

  const parts = raw.split('/').filter(Boolean);
  const head = parts[0] as AppView | 'home';
  const second = parts[1] ?? null;
  const third = parts[2] ?? null;

  if (head === 'home') {
    const section = second && HOME_ANCHORS.has(second) ? second : null;
    return { view: 'home', focus: third, section };
  }

  if (SUBPAGE_VIEWS.has(head as AppView)) {
    return { view: head as AppView, focus: second, section: null };
  }

  if (head === 'app') {
    try {
      return {
        view: sessionStorage.getItem(STORAGE_KEY) ? 'app' : 'signin',
        focus: second,
        section: null,
      };
    } catch {
      return { view: 'signin', focus: null, section: null };
    }
  }

  if (HOME_ANCHORS.has(head)) {
    return { view: 'home', focus: second, section: head };
  }

  return { view: 'home', focus: null, section: null };
};

export const App: React.FC = () => {
  const [session, setSession] = useState<AuthSession | null>(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthSession) : null;
    } catch {
      return null;
    }
  });

  const initialRoute = resolveHashRoute();
  const [view, setView] = useState<AppView>(initialRoute.view);
  const [focusId, setFocusId] = useState<string | null>(initialRoute.focus);
  const [homeFocus, setHomeFocus] = useState<{ section: string | null; target: string | null; nonce: number }>({
    section: initialRoute.section,
    target: initialRoute.focus,
    nonce: 0,
  });

  const [selectedPlan, setSelectedPlan] = useState<'free' | 'pro' | 'enterprise'>('pro');

  useEffect(() => {
    if (initialRoute.view === 'home' && initialRoute.section) {
      window.setTimeout(() => {
        const el = document.getElementById(initialRoute.section!);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 90);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleHash = () => {
      const parsed = resolveHashRoute();
      setView(parsed.view);
      setFocusId(parsed.focus);
      if (parsed.view === 'home' && parsed.section) {
        setHomeFocus((prev) => ({ section: parsed.section, target: parsed.focus, nonce: prev.nonce + 1 }));
        window.setTimeout(() => {
          const el = document.getElementById(parsed.section!);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 90);
      }
    };
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [session]);

  const navigateView = (next: AppView, nextFocus?: string) => {
    const normalizedFocus = nextFocus ?? null;
    if (next === 'app' && !session) {
      setView('signin');
      setFocusId(null);
      window.location.hash = '#signin';
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    setView(next);
    setFocusId(normalizedFocus);
    window.location.hash =
      next === 'home'
        ? ''
        : normalizedFocus
          ? `#${next}/${normalizedFocus}`
          : `#${next}`;
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const navigateSection = (sectionId: string, sectionFocus?: string) => {
    const target = sectionFocus ?? null;
    const nextHash =
      sectionId === 'home'
        ? ''
        : target
          ? `#home/${sectionId}/${target}`
          : `#home/${sectionId}`;

    setFocusId(target);
    setHomeFocus((prev) => ({ section: sectionId, target, nonce: prev.nonce + 1 }));
    if (view !== 'home') {
      setView('home');
    }
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    window.setTimeout(() => {
      if (sectionId === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    }, view !== 'home' ? 95 : 20);
  };

  const updatePersistedSession = (nextSession: AuthSession) => {
    setSession(nextSession);
    try {
      const { bearerToken: _dropJwt, ...rest } = nextSession;
      const metadataOnly: AuthSession = nextSession.cookieAuth
        ? {
            tenantId: rest.tenantId,
            email: rest.email,
            plan: rest.plan,
            role: rest.role,
            name: rest.name,
            cookieAuth: true,
            isDemo: rest.isDemo,
          }
        : rest;
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(metadataOnly));
    } catch {
      // ignore storage errors
    }
  };

  const handleAuthenticated = (nextSession: AuthSession) => {
    updatePersistedSession(nextSession);
    setView('app');
    window.location.hash = '#app';
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleSignOut = () => {
    void safeFetchJson('/v1/auth/logout', { method: 'POST' });
    setSession(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    navigateView('home');
  };

  useEffect(() => {
    document.title = VIEW_TITLES[view] || VIEW_TITLES.home;
  }, [view]);

  // Verify persisted session against /v1/auth/me on initial mount so expired HttpOnly cookies clear cleanly
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    const headers: Record<string, string> = {};
    if (session.bearerToken) headers.Authorization = `Bearer ${session.bearerToken}`;
    else if (session.apiKey && !session.cookieAuth) headers['X-API-Key'] = session.apiKey;

    void safeFetchJson('/v1/auth/me', { headers }).then((res) => {
      if (cancelled) return;
      if (res.ok && res.data) {
        updatePersistedSession({
          ...session,
          tenantId: res.data.tenant_id || session.tenantId,
          email: res.data.email || session.email,
          plan: res.data.plan || session.plan,
          role: res.data.role || session.role,
          name: res.data.name || session.name,
        });
      } else if (!res.ok && res.status === 401) {
        setSession(null);
        try {
          sessionStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore
        }
        if (window.location.hash.startsWith('#app')) {
          setView('signin');
          window.location.hash = '#signin';
        }
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (view === 'app' && session) {
    return (
      <PortalErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <DashboardApp
            session={session}
            onUpdateSession={updatePersistedSession}
            onSignOut={handleSignOut}
            onExitToPublic={() => navigateView('home')}
          />
        </Suspense>
      </PortalErrorBoundary>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111]">
      <Navbar
        currentView={view}
        session={session}
        onNavigateSection={navigateSection}
        onNavigateView={navigateView}
      />

      <PortalErrorBoundary>
      <Suspense fallback={<PageLoader />}>
      {view === 'home' && (
        <HomeSections
          onNavigateView={navigateView}
          onScrollSection={navigateSection}
          focusedSolutionId={homeFocus.section === 'solutions' ? homeFocus.target : null}
          focusNonce={homeFocus.nonce}
        />
      )}

      {view === 'pricing' && (
        <PricingPage
          onBackHome={() => navigateView('home')}
          onNavigateView={navigateView}
          onSelectPlan={(plan) => {
            setSelectedPlan(plan);
            navigateView('signup');
          }}
        />
      )}

      {view === 'docs' && (
        <DocumentationPage
          onBackHome={() => navigateView('home')}
          onNavigateView={navigateView}
        />
      )}

      {view === 'research' && (
        <ResearchPage
          onBackHome={() => navigateView('home')}
          onNavigateView={navigateView}
        />
      )}

      {view === 'api' && (
        <ApiReferencePage onBackHome={() => navigateView('home')} onNavigateView={navigateView} focusId={focusId} />
      )}

      {view === 'models' && (
        <ModelsPage onBackHome={() => navigateView('home')} onNavigateView={navigateView} focusId={focusId} />
      )}

      {view === 'benchmarks' && (
        <BenchmarksPage onBackHome={() => navigateView('home')} onNavigateView={navigateView} focusId={focusId} />
      )}

      {view === 'releases' && (
        <ReleasesPage onBackHome={() => navigateView('home')} onNavigateView={navigateView} focusId={focusId} />
      )}

      {view === 'solutions' && (
        <SolutionsPage onBackHome={() => navigateView('home')} onNavigateView={navigateView} focusId={focusId} />
      )}

      {view === 'company' && (
        <CompanyPage onBackHome={() => navigateView('home')} onNavigateView={navigateView} focusId={focusId} />
      )}

      {view === 'enterprise' && (
        <EnterprisePage onBackHome={() => navigateView('home')} onNavigateView={navigateView} focusId={focusId} />
      )}

      {view === 'contact' && (
        <ContactPage onBackHome={() => navigateView('home')} onNavigateView={navigateView} focusId={focusId} />
      )}

      {(view === 'privacy' || view === 'terms' || view === 'security') && (
        <LegalSecurityPage
          section={view}
          onBackHome={() => navigateView('home')}
          onNavigateView={navigateView}
        />
      )}

      {(view === 'signin' || view === 'signup') && (
        <AuthPage
          mode={view}
          initialPlan={selectedPlan}
          onBackHome={() => navigateView('home')}
          onNavigateView={navigateView}
          onAuthenticated={handleAuthenticated}
        />
      )}
      </Suspense>
      </PortalErrorBoundary>

      <Footer
        onNavigateView={navigateView}
        onNavigateSection={navigateSection}
      />
    </div>
  );
};

export default App;
