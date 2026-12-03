import React, { useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { HomeSections } from './components/HomeSections';
import { Navbar } from './components/Navbar';
import { AppView, AuthSession } from './data/kramaData';
import { DashboardApp } from './pages/DashboardApp';
import {
  AuthPage,
  DocumentationPage,
  PricingPage,
  ResearchPage,
} from './pages/PublicPages';
import {
  ApiReferencePage,
  BenchmarksPage,
  CompanyPage,
  ContactPage,
  EnterprisePage,
  LegalSecurityPage,
  ModelsPage,
  ReleasesPage,
  SolutionsPage,
} from './pages/ExtraPages';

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
  const raw = window.location.hash.replace(/^#/, '');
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
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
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
    setSession(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    navigateView('home');
  };

  if (view === 'app' && session) {
    return (
      <DashboardApp
        session={session}
        onUpdateSession={updatePersistedSession}
        onSignOut={handleSignOut}
        onExitToPublic={() => navigateView('home')}
      />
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

      <Footer
        onNavigateView={navigateView}
        onNavigateSection={navigateSection}
      />
    </div>
  );
};

export default App;
