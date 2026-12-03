import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from 'framer-motion';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Boxes,
  ChevronDown,
  Cpu,
  FileCode2,
  Layers,
  Menu,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { AppView, AuthSession } from '../data/kramaData';

interface NavbarProps {
  currentView: AppView;
  session: AuthSession | null;
  onNavigateSection: (sectionId: string, focusId?: string) => void;
  onNavigateView: (view: AppView, focusId?: string) => void;
}

interface DropdownEntry {
  name: string;
  desc: string;
  badge?: string;
  Icon: React.ComponentType<{ className?: string }>;
  action: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  session,
  onNavigateSection,
  onNavigateView,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [hoveredSubItem, setHoveredSubItem] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Cursor spotlight along the center frosted dock
  const dockRef = useRef<HTMLElement | null>(null);
  const dockMouseX = useMotionValue(-100);
  const dockMouseY = useMotionValue(-100);
  const smoothDockX = useSpring(dockMouseX, { stiffness: 320, damping: 28 });
  const smoothDockY = useSpring(dockMouseY, { stiffness: 320, damping: 28 });
  const dockSpotlight = useMotionTemplate`radial-gradient(120px circle at ${smoothDockX}px ${smoothDockY}px, rgba(16, 185, 129, 0.12), rgba(99, 102, 241, 0.08) 48%, transparent 80%)`;

  const handleScroll = useCallback(() => {
    setScrolled(window.scrollY > 22);
    if (currentView !== 'home') return;
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80) {
      setActiveSection('company');
      return;
    }
    const ids = ['home', 'platform', 'solutions', 'resources', 'company'];
    let current = 'home';
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= 190) {
        current = id;
      }
    }
    setActiveSection(current);
  }, [currentView]);

  useEffect(() => {
    handleScroll();
    let rafTick = 0;
    const onScroll = () => {
      if (rafTick) return;
      rafTick = requestAnimationFrame(() => {
        rafTick = 0;
        handleScroll();
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafTick) cancelAnimationFrame(rafTick);
      window.removeEventListener('scroll', onScroll);
    };
  }, [handleScroll]);

  const activeNavId = (() => {
    if (currentView === 'models') return 'platform';
    if (currentView === 'solutions') return 'solutions';
    if (
      currentView === 'docs' ||
      currentView === 'research' ||
      currentView === 'benchmarks' ||
      currentView === 'api' ||
      currentView === 'releases'
    ) {
      return 'resources';
    }
    if (
      currentView === 'pricing' ||
      currentView === 'company' ||
      currentView === 'enterprise' ||
      currentView === 'contact' ||
      currentView === 'privacy' ||
      currentView === 'terms' ||
      currentView === 'security'
    ) {
      return 'company';
    }
    if (currentView === 'home') return activeSection;
    return null;
  })();

  const handleDockMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = dockRef.current?.getBoundingClientRect();
    if (!rect) return;
    dockMouseX.set(e.clientX - rect.left);
    dockMouseY.set(e.clientY - rect.top);
  };

  const dropdowns: {
    id: string;
    label: string;
    primarySection: string;
    header: string;
    footerHint: string;
    items: DropdownEntry[];
  }[] = [
    {
      id: 'platform',
      label: 'Platform',
      primarySection: 'platform',
      header: 'PLATFORM ARCHITECTURE',
      footerHint: 'Pure Python · NumPy / SciPy L-BFGS-B',
      items: [
        {
          name: 'Forecasting Models',
          desc: 'AutoKrama, Neural AR-Net, BoostedKrama, Theta, ETS & Ridge AR',
          badge: '8+ Engines',
          Icon: Cpu,
          action: () => onNavigateView('models'),
        },
        {
          name: 'Algorithms & Features',
          desc: 'Fourier, PELT, Pinball quantiles, conformal CI & hierarchical MinT',
          badge: 'Core AI',
          Icon: Activity,
          action: () => onNavigateSection('platform'),
        },
        {
          name: 'Workspace App',
          desc: 'Datasets, anomaly cleaning, walk-forward backtests & exports',
          badge: 'SaaS UI',
          Icon: Layers,
          action: () => onNavigateView(session ? 'app' : 'signup'),
        },
      ],
    },
    {
      id: 'solutions',
      label: 'Solutions',
      primarySection: 'solutions',
      header: 'INDUSTRY APPLICATIONS',
      footerHint: '6 Production Domains · Calibrated CI',
      items: [
        {
          name: 'Finance & Banking',
          desc: 'Capital flows, volatility regimes & liquidity forecasting',
          badge: 'Regime & Flow',
          Icon: TrendingUp,
          action: () => onNavigateSection('solutions', 'finance'),
        },
        {
          name: 'Retail & Demand Planning',
          desc: 'Multi-seasonal SKU demand, holiday shifts & promo isolation',
          badge: 'S&OP',
          Icon: Boxes,
          action: () => onNavigateSection('solutions', 'retail'),
        },
        {
          name: 'Energy, Supply Chain & Ops',
          desc: 'Grid dispatch, lead-time shifts & FinOps capacity planning',
          badge: 'Multi-Domain',
          Icon: ShieldCheck,
          action: () => onNavigateSection('solutions', 'energy'),
        },
      ],
    },
    {
      id: 'resources',
      label: 'Resources',
      primarySection: 'resources',
      header: 'DOCS, RESEARCH & BENCHMARKS',
      footerHint: 'Up to 6.2x Lower MAE vs Legacy Baseline',
      items: [
        {
          name: 'Performance Benchmarks',
          desc: 'Out-of-sample MAE & speed comparisons vs Legacy L2 Baseline',
          badge: 'Verified Gain',
          Icon: Sparkles,
          action: () => onNavigateView('benchmarks'),
        },
        {
          name: 'Documentation & API',
          desc: 'Python SDK quickstart & multi-tenant FastAPI route reference',
          badge: 'Developer Docs',
          Icon: FileCode2,
          action: () => onNavigateView('docs'),
        },
        {
          name: 'Research & Papers',
          desc: 'Technical notes on MAP optimization, PELT & split conformal bounds',
          badge: 'Monographs',
          Icon: BookOpen,
          action: () => onNavigateView('research'),
        },
      ],
    },
    {
      id: 'company',
      label: 'Company',
      primarySection: 'company',
      header: 'PRICING, VISION & CONTACT',
      footerHint: 'Apache-2.0 Core · VPC & Air-Gapped Ready',
      items: [
        {
          name: 'Pricing & Plans',
          desc: 'Transparent Krama Open & Krama Pro plans with dedicated deployment',
          badge: 'Plans',
          Icon: Layers,
          action: () => onNavigateView('pricing'),
        },
        {
          name: 'About Krama & Vision',
          desc: 'Open-source NumPy foundation built by Anagatam',
          badge: 'Company',
          Icon: Cpu,
          action: () => onNavigateView('company', 'krama'),
        },
        {
          name: 'Enterprise & Partnerships',
          desc: 'Dedicated deployments, custom SLAs & compliance inquiries',
          badge: 'Enquiries',
          Icon: ShieldCheck,
          action: () => onNavigateView('enterprise'),
        },
      ],
    },
  ];

  const renderDockButton = (
    id: string,
    label: string,
    onClick: () => void,
    hasChevron = false,
    isOpen = false
  ) => {
    const isActive = activeNavId === id;
    const isHovered = hoveredNav === id && !isActive;

    return (
      <motion.button
        type="button"
        whileTap={{ scale: 0.96 }}
        onClick={onClick}
        className="relative inline-flex items-center gap-1 px-4 py-1.5 text-[13px] rounded-full cursor-pointer select-none"
      >
        {/* Soft Ghost Hover Pill (follows pointer independently of active section) */}
        {isHovered && (
          <motion.span
            layoutId="krama-nav-hover-pill"
            transition={{ type: 'spring', stiffness: 460, damping: 34 }}
            className="absolute inset-0 rounded-full bg-slate-200/70"
          />
        )}

        {/* Crisp Elevated Active Section Pill */}
        {isActive && (
          <motion.span
            layoutId="krama-nav-active-pill"
            transition={{ type: 'spring', stiffness: 440, damping: 32 }}
            className="absolute inset-0 rounded-full bg-white shadow-[0_1px_4px_rgba(15,23,42,0.08),0_0_0_1px_rgba(15,23,42,0.05)]"
          />
        )}

        <span
          className={`relative z-10 inline-flex items-center gap-1.5 transition-colors duration-150 ${
            isActive
              ? 'text-slate-950 font-semibold'
              : isHovered
                ? 'text-slate-950 font-medium'
                : 'text-slate-600 font-medium'
          }`}
        >
          {isActive && (
            <motion.span
              layoutId="krama-nav-live-dot"
              transition={{ type: 'spring', stiffness: 480, damping: 30 }}
              className="w-1.5 h-1.5 rounded-full bg-emerald-500"
            />
          )}
          <span>{label}</span>
        </span>

        {hasChevron && (
          <motion.span
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 440, damping: 24 }}
            className="relative z-10 flex items-center"
          >
            <ChevronDown
              className={`w-3.5 h-3.5 transition-colors ${
                isOpen || isHovered ? 'text-slate-700' : 'text-slate-400'
              }`}
            />
          </motion.span>
        )}
      </motion.button>
    );
  };

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 280, damping: 26 }}
      className={`sticky top-0 z-50 w-full transition-[padding] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        scrolled ? 'pt-2.5 px-4 sm:px-6' : 'pt-0 px-0'
      }`}
    >
      <div
        className={`relative mx-auto transition-[max-width,border-radius,padding,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          scrolled
            ? 'max-w-[1220px] rounded-full p-[4px] border border-dotted border-[#CBD5E1] bg-[#FAF7F0]/95 backdrop-blur-sm shadow-[0_10px_32px_rgba(15,23,42,0.07)]'
            : 'max-w-full bg-[#FAF7F0]/96 border-b border-slate-200/80'
        }`}
      >
        <div
          className={`flex items-center justify-between gap-4 transition-all duration-500 ${
            scrolled
              ? 'h-[54px] px-4 sm:px-5 rounded-full border border-black/[0.08] bg-[#FAF7F0]/95'
              : 'h-[70px] px-6 sm:px-8 lg:px-10 max-w-7xl mx-auto'
          }`}
        >
          {/* Left: Krama Animated Signal Logo */}
          <motion.a
            href="#home"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
            whileHover="hover"
            whileTap={{ scale: 0.96 }}
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('home');
            }}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer group/brand"
          >
            <motion.span
              variants={{ hover: { scale: 1.09, rotate: -5 } }}
              transition={{ type: 'spring', stiffness: 450, damping: 20 }}
              className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 flex items-center justify-center ring-1 ring-black/10 overflow-hidden"
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className="relative z-10"
              >
                {/* Base curve */}
                <path
                  d="M2.5 11.5L6 8L8.5 10L13.5 4.5"
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Traveling luminous pulse along trajectory (CSS GPU animation, zero JS RAF) */}
                <path
                  d="M2.5 11.5L6 8L8.5 10L13.5 4.5"
                  stroke="#FFFFFF"
                  strokeWidth="1.85"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-logo-trace"
                />
                {/* Beacon sonar ring (CSS animation) */}
                <circle
                  cx="13.5"
                  cy="4.5"
                  r="3.1"
                  fill="#34D399"
                  className="animate-beacon-ring"
                />
                <circle cx="13.5" cy="4.5" r="1.5" fill="#34D399" />
              </svg>
            </motion.span>
            <div className="flex items-center gap-2">
              <span className="font-sans font-bold text-[19px] tracking-[-0.03em] text-slate-950">
                Krama
              </span>
              <span className="hidden xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100/90 border border-slate-200/80 font-mono text-[9.5px] font-semibold text-slate-600 transition-colors group-hover/brand:border-emerald-300 group-hover/brand:text-emerald-800 group-hover/brand:bg-emerald-50/70">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                v1.0
              </span>
            </div>
          </motion.a>

          {/* Center: Double-Bordered Kinetic Nav Dock with Cursor Spotlight */}
          <motion.nav
            ref={dockRef}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            onMouseMove={handleDockMove}
            onMouseLeave={() => {
              setHoveredNav(null);
              setOpenDropdown(null);
              setHoveredSubItem(null);
              dockMouseX.set(-200);
            }}
            className="hidden lg:flex relative items-center p-[3px] rounded-full border border-dotted border-[#CBD5E1] bg-white hover:border-[#94A3B8] transition-colors duration-200"
          >
            <div className="relative flex items-center p-1 rounded-full bg-slate-100/80 border border-black/[0.06] overflow-visible">
              {/* Soft cursor spotlight wash inside the dock pill */}
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{ background: dockSpotlight }}
              />

              {/* Home */}
              <div
                onMouseEnter={() => {
                  setHoveredNav('home');
                  setOpenDropdown(null);
                }}
              >
                {renderDockButton('home', 'Home', () => onNavigateSection('home'))}
              </div>

              {/* Dropdown Tabs */}
              {dropdowns.map((dd) => {
                const isOpen = openDropdown === dd.id;
                return (
                  <div
                    key={dd.id}
                    onMouseEnter={() => {
                      setHoveredNav(dd.id);
                      setOpenDropdown(dd.id);
                      setHoveredSubItem(null);
                    }}
                    className="relative"
                  >
                    {renderDockButton(
                      dd.id,
                      dd.label,
                      () => {
                        setOpenDropdown(null);
                        onNavigateSection(dd.primarySection);
                      },
                      true,
                      isOpen
                    )}

                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 12, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.97 }}
                          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                          className="absolute top-full left-0 pt-3.5 z-50 origin-top-left"
                        >
                          <div className="trata-box-container shadow-[0_22px_54px_rgba(15,23,42,0.12)]">
                            <div className="trata-box w-[364px] p-2 bg-white overflow-hidden">
                              <div className="px-3 py-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-100 mb-1 flex items-center justify-between">
                                <span>{dd.header}</span>
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              </div>
                              <div className="space-y-0.5 pt-1">
                                {dd.items.map((item, idx) => {
                                  const subActive = hoveredSubItem === item.name;
                                  const ItemIcon = item.Icon;
                                  return (
                                    <motion.button
                                      key={item.name}
                                      type="button"
                                      initial={{ opacity: 0, x: -6 }}
                                      animate={{ opacity: 1, x: 0 }}
                                      transition={{
                                        duration: 0.2,
                                        delay: idx * 0.035,
                                        ease: [0.16, 1, 0.3, 1],
                                      }}
                                      onMouseEnter={() => setHoveredSubItem(item.name)}
                                      onClick={() => {
                                        setOpenDropdown(null);
                                        item.action();
                                      }}
                                      className="relative w-full px-3 py-2.5 rounded-lg text-left flex items-start gap-3 cursor-pointer"
                                    >
                                      {subActive && (
                                        <motion.span
                                          layoutId={`dropdown-hover-${dd.id}`}
                                          transition={{ type: 'spring', stiffness: 520, damping: 36 }}
                                          className="absolute inset-0 rounded-lg bg-slate-100/85"
                                        />
                                      )}
                                      <span
                                        className={`relative z-10 w-7 h-7 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-all duration-150 ${
                                          subActive
                                            ? 'bg-slate-950 border-slate-950 text-white scale-105'
                                            : 'bg-slate-50 border-slate-200 text-slate-600'
                                        }`}
                                      >
                                        <ItemIcon className="w-3.5 h-3.5" />
                                      </span>
                                      <div className="relative z-10 flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-[13px] font-semibold text-slate-900 inline-flex items-center gap-1">
                                            <span>{item.name}</span>
                                            <ArrowRight
                                              className={`w-3 h-3 text-emerald-600 transition-all duration-150 ${
                                                subActive ? 'opacity-100 translate-x-0.5' : 'opacity-0 -translate-x-1'
                                              }`}
                                            />
                                          </span>
                                          {item.badge && (
                                            <span className="text-[9.5px] font-mono text-slate-500 bg-white border border-slate-200/80 px-1.5 py-0.5 rounded shrink-0">
                                              {item.badge}
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-[11.5px] text-slate-500 leading-snug mt-0.5">
                                          {item.desc}
                                        </p>
                                      </div>
                                    </motion.button>
                                  );
                                })}
                              </div>
                              <div className="mt-1.5 px-3 py-1.5 border-t border-slate-100 font-mono text-[9.5px] text-slate-400 flex items-center justify-between">
                                <span>{dd.footerHint}</span>
                                <span className="text-slate-500">↵ Jump</span>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </motion.nav>

          {/* Right: Kinetic Action Controls */}
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.48, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="hidden lg:flex items-center gap-2 shrink-0"
          >
            {session ? (
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onNavigateView('app')}
                className="krama-shimmer-btn group inline-flex items-center gap-1.5 bg-slate-950 hover:bg-slate-800 text-white px-4.5 py-2 rounded-full text-[13px] font-semibold transition-colors cursor-pointer"
              >
                <span>API Portal</span>
                <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </motion.button>
            ) : (
              <>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onNavigateView('signin')}
                  className="px-4 py-2 rounded-full text-[13px] font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100/85 border border-transparent hover:border-slate-200/80 transition-all cursor-pointer"
                >
                  Sign In
                </motion.button>

                <div className="p-[2px] rounded-full border border-dotted border-[#CBD5E1] hover:border-[#94A3B8] transition-colors bg-white">
                  <motion.button
                    type="button"
                    whileHover="hover"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onNavigateView('signup')}
                    className="krama-shimmer-btn group inline-flex items-center gap-1.5 bg-slate-950 hover:bg-slate-800 text-white px-5 py-1.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 transition-transform duration-200 group-hover:scale-125" />
                    <span>Get Started</span>
                    <span className="relative w-3.5 h-3.5 overflow-hidden inline-flex items-center justify-center">
                      <motion.span
                        variants={{ hover: { x: 14, y: -14, opacity: 0 } }}
                        transition={{ duration: 0.2 }}
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </motion.span>
                      <motion.span
                        initial={{ x: -14, y: 14, opacity: 0 }}
                        variants={{ hover: { x: 0, y: 0, opacity: 1 } }}
                        transition={{ duration: 0.2 }}
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </motion.span>
                    </span>
                  </motion.button>
                </div>
              </>
            )}
          </motion.div>

          {/* Mobile Controls */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateView(session ? 'app' : 'signup')}
              className="krama-shimmer-btn bg-slate-950 text-white px-4 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer"
            >
              {session ? 'API Portal' : 'Get Started'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="p-2 rounded-lg border border-slate-200 text-slate-900 cursor-pointer"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden overflow-hidden bg-[#FAF7F0] border-b border-slate-200 px-6 py-4 space-y-2 shadow-sm"
          >
            {[
              { label: 'Home', fn: () => onNavigateSection('home') },
              { label: 'Platform', fn: () => onNavigateSection('platform') },
              { label: 'Solutions', fn: () => onNavigateSection('solutions') },
              { label: 'Resources', fn: () => onNavigateSection('resources') },
              { label: 'Company', fn: () => onNavigateSection('company') },
            ].map((m) => (
              <button
                key={m.label}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  m.fn();
                }}
                className="block w-full text-left py-2 text-[14px] font-medium text-slate-800 cursor-pointer"
              >
                {m.label}
              </button>
            ))}
            <div className="pt-3 border-t border-slate-100 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigateView('signin');
                }}
                className="px-4 py-2 rounded-full border border-slate-200 text-[13px] font-medium cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigateView(session ? 'app' : 'signup');
                }}
                className="bg-slate-950 text-white px-5 py-2 rounded-full text-[13px] font-semibold cursor-pointer"
              >
                {session ? 'API Portal' : 'Get Started'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
};
