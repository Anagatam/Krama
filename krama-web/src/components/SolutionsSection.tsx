import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Boxes,
  Plus,
  Server,
  ShoppingBag,
  TrendingUp,
  Truck,
  Zap,
} from 'lucide-react';
import { AppView, INDUSTRY_APPLICATIONS } from '../data/kramaData';
import { Reveal } from './Reveal';
import { SectionStatusLight } from './SectionStatusLight';

interface SolutionsSectionProps {
  onNavigateView: (view: AppView, focusId?: string) => void;
  focusedId?: string | null;
  focusNonce?: number;
}

const DOMAIN_META: Record<
  string,
  {
    Icon: React.ComponentType<{ className?: string }>;
    iconCls: string;
    tag: string;
    apiHint: string;
  }
> = {
  finance: {
    Icon: TrendingUp,
    iconCls: 'bg-indigo-50 border-indigo-200 text-indigo-700',
    tag: 'Ensemble · PELT',
    apiHint: 'EnsembleForecaster(conformal_alpha=0.10)',
  },
  retail: {
    Icon: ShoppingBag,
    iconCls: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    tag: 'Holidays · Huber',
    apiHint: 'Krama(seasonality="multiplicative", robust=True)',
  },
  energy: {
    Icon: Zap,
    iconCls: 'bg-amber-50 border-amber-200 text-amber-700',
    tag: 'Conformal 90%',
    apiHint: 'Krama(fourier_order=12, regressors=["temp"])',
  },
  demand: {
    Icon: Boxes,
    iconCls: 'bg-slate-100 border-slate-300 text-slate-800',
    tag: 'Logistic · /v1',
    apiHint: 'Krama(growth="logistic", cap=1.0, floor=0.0)',
  },
  supply_chain: {
    Icon: Truck,
    iconCls: 'bg-amber-50 border-amber-200 text-amber-700',
    tag: 'PELT Breaks',
    apiHint: 'Krama(changepoint_method="pelt", mad_filter=True)',
  },
  operations: {
    Icon: Server,
    iconCls: 'bg-rose-50 border-rose-200 text-rose-700',
    tag: 'MAD · Audit',
    apiHint: 'POST /v1/detect/anomalies',
  },
};

function renderInlineCode(text: string): React.ReactNode[] {
  return text.split(/(`[^`]+`)/g).map((segment, idx) => {
    if (segment.startsWith('`') && segment.endsWith('`') && segment.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200/80 font-mono text-[12px] text-slate-900"
        >
          {segment.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{segment}</React.Fragment>;
  });
}

export const SolutionsSection: React.FC<SolutionsSectionProps> = ({
  onNavigateView,
  focusedId = null,
  focusNonce = 0,
}) => {
  const [openId, setOpenId] = useState<string | null>(
    focusedId || INDUSTRY_APPLICATIONS[0].id
  );

  useEffect(() => {
    if (focusedId && INDUSTRY_APPLICATIONS.some((a) => a.id === focusedId)) {
      setOpenId(focusedId);
    }
  }, [focusedId, focusNonce]);

  return (
    <section
      id="solutions"
      className="scroll-mt-20 py-20 sm:py-24 border-b border-dotted border-black/20 bg-[#FAF7F0]"
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10">
        {/* Centered Section Header */}
        <Reveal>
          <div className="text-left sm:text-center max-w-3xl mx-auto mb-12">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-[11px] font-mono uppercase tracking-wider text-slate-600 mb-4">
              <SectionStatusLight sectionId="solutions" />
              03 / SOLUTIONS
            </div>
            <h2 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl text-[#111111] tracking-[-0.03em] leading-[1.12] [text-wrap:balance] max-w-2xl sm:mx-auto mb-3.5">
              Tailored forecasting for every critical industry.
            </h2>
            <p className="text-[16px] sm:text-[18px] text-slate-600 leading-relaxed [text-wrap:balance] max-w-xl sm:mx-auto">
              Explore how Krama handles regime breaks, seasonal demand, and uncertainty bounds across six core sectors.
            </p>
          </div>
        </Reveal>

        {/* Architectural Double-Border Card Wrapping the Strict 12-Col Aligned Accordion */}
        <Reveal delay={70}>
          <div className="trata-box-container">
            <div className="trata-box group overflow-hidden">
            <div className="px-4 sm:px-6 py-3 bg-slate-50/90 border-b border-slate-200/90 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="flex items-center gap-2 select-none" aria-hidden="true">
                  <span className="w-3 h-3 rounded-full bg-slate-300/85 border border-slate-300 transition-colors duration-200 group-hover:bg-[#FF5F56] group-hover:border-[#E0443E]" />
                  <span className="w-3 h-3 rounded-full bg-slate-300/85 border border-slate-300 transition-colors duration-200 delay-[35ms] group-hover:bg-[#FFBD2E] group-hover:border-[#DEA123]" />
                  <span className="w-3 h-3 rounded-full bg-slate-300/85 border border-slate-300 transition-colors duration-200 delay-[70ms] group-hover:bg-[#27C93F] group-hover:border-[#1AAB29]" />
                </div>
                <span className="hidden sm:inline-block h-4 w-px bg-slate-200/90" aria-hidden="true" />
                <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-700">
                  Industry Solutions Matrix
                </span>
              </div>
              <span className="font-mono text-[10.5px] text-slate-500">
                6 Production Domains · Click row to expand
              </span>
            </div>

            <div className="divide-y divide-slate-200/90">
            {INDUSTRY_APPLICATIONS.map((app, idx) => {
              const isOpen = openId === app.id;
              const num = `0${idx + 1}`;
              const meta = DOMAIN_META[app.id] ?? DOMAIN_META.finance;
              const DomainIcon = meta.Icon;

              return (
                <div
                  key={app.id}
                  className={`relative transition-colors duration-300 ${
                    isOpen ? 'bg-slate-50/55' : 'bg-white hover:bg-slate-50/40'
                  }`}
                >
                  {/* Row Header Trigger — strictly 12-col aligned with expanded panel */}
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : app.id)}
                    aria-expanded={isOpen}
                    className="group w-full py-5 sm:py-6 px-4 sm:px-6 text-left grid grid-cols-1 lg:grid-cols-12 items-center gap-3 lg:gap-8 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-900/20"
                  >
                    {/* Left 7 Cols: fixed 84px [Index + Icon] track + Domain Title & Subtitle */}
                    <div className="lg:col-span-7 flex items-center justify-between gap-4 min-w-0">
                      <div className="grid grid-cols-[72px_1fr] sm:grid-cols-[84px_1fr] items-center gap-2 min-w-0 flex-1">
                        <div className="flex items-center gap-2.5 sm:gap-3">
                          <span
                            className={`font-mono text-xs font-bold tabular-nums transition-colors duration-200 ${
                              isOpen
                                ? 'text-slate-950'
                                : 'text-slate-400 group-hover:text-slate-700'
                            }`}
                          >
                            {num}
                          </span>
                          <span
                            className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-all duration-200 group-hover:scale-105 ${
                              isOpen
                                ? meta.iconCls
                                : 'bg-slate-50 border-slate-200 text-slate-500 group-hover:text-slate-800'
                            }`}
                          >
                            <DomainIcon className="w-3.5 h-3.5" />
                          </span>
                        </div>

                        <div className="min-w-0">
                          <div className="font-sans font-bold text-[17.5px] sm:text-[19px] text-slate-950 truncate">
                            {app.label}
                          </div>
                          <div className="text-[13px] text-slate-500 truncate mt-0.5">
                            {app.sub}
                          </div>
                        </div>
                      </div>

                      {/* Mobile/Tablet toggle button */}
                      <span
                        className={`lg:hidden w-7 h-7 rounded-full border flex items-center justify-center shrink-0 transition-all duration-200 ${
                          isOpen
                            ? 'bg-slate-950 border-slate-950 text-white'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <motion.span
                          animate={{ rotate: isOpen ? 45 : 0 }}
                          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                          className="flex items-center justify-center"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </motion.span>
                      </span>
                    </div>

                    {/* Right 5 Cols (Desktop): flush-left tag + flush-right toggle */}
                    <div className="hidden lg:flex lg:col-span-5 items-center justify-between gap-4">
                      <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200/90 font-mono text-[10.5px] text-slate-600">
                        {meta.tag}
                      </span>
                      <span
                        className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 transition-all duration-200 ${
                          isOpen
                            ? 'bg-slate-950 border-slate-950 text-white'
                            : 'bg-white border-slate-200 text-slate-600 group-hover:border-slate-400 group-hover:text-slate-950'
                        }`}
                      >
                        <motion.span
                          animate={{ rotate: isOpen ? 45 : 0 }}
                          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                          className="flex items-center justify-center"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </motion.span>
                      </span>
                    </div>
                  </button>

                  {/* Smooth Expandable Detail Row — identical 12-col + 84px track alignment */}
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="content"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{
                          height: 'auto',
                          opacity: 1,
                          transition: {
                            height: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
                            opacity: { duration: 0.24, delay: 0.06 },
                          },
                        }}
                        exit={{
                          height: 0,
                          opacity: 0,
                          transition: {
                            height: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
                            opacity: { duration: 0.16 },
                          },
                        }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 sm:px-6 pb-7 pt-1 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                          {/* Left 7 Cols: aligned cleanly under domain title after 84px track */}
                          <div className="lg:col-span-7 sm:grid sm:grid-cols-[84px_1fr] gap-2">
                            <div className="hidden sm:block" aria-hidden="true" />
                            <div>
                              <h3 className="font-sans font-semibold text-[16.5px] sm:text-[17.5px] text-slate-950 mb-2 leading-snug">
                                {app.headline}
                              </h3>
                              <p className="text-[14px] text-slate-600 leading-relaxed mb-5 max-w-xl">
                                {renderInlineCode(app.detail)}
                              </p>
                              <div className="flex flex-wrap items-center gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => onNavigateView('solutions', app.id)}
                                  className="krama-shimmer-btn inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-slate-950 border border-slate-950 font-mono text-[11px] font-semibold text-white hover:bg-slate-800 hover:border-slate-800 cursor-pointer"
                                >
                                  <span>View Domain Brief</span>
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onNavigateView('signup')}
                                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border border-slate-300 font-mono text-[11px] font-semibold text-slate-900 hover:bg-slate-950 hover:text-white hover:border-slate-950 transition-all duration-200 cursor-pointer"
                                >
                                  <span>Launch Workspace</span>
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </button>
                                <code className="px-2.5 py-1 rounded-md bg-white border border-slate-200/90 font-mono text-[10.5px] text-slate-600 truncate max-w-full">
                                  {meta.apiHint}
                                </code>
                              </div>
                            </div>
                          </div>

                          {/* Right 5 Cols: Spec Table flush with top tag and toggle button! */}
                          <div className="lg:col-span-5 sm:pl-[92px] lg:pl-0">
                            <div className="rounded-xl border border-slate-200/95 bg-white divide-y divide-slate-200/80 overflow-hidden font-mono">
                              <div className="px-4 py-2 bg-slate-50/90 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                <span>Domain Guarantees</span>
                                <span className="text-emerald-700">Verified</span>
                              </div>
                              {app.metrics.map((m) => (
                                <div
                                  key={m.label}
                                  className="px-4 py-3 flex items-center justify-between gap-4 text-xs"
                                >
                                  <span className="text-slate-500 text-[11px] truncate">
                                    {m.label}
                                  </span>
                                  <span className="font-bold text-slate-950 text-right shrink-0">
                                    {m.value}
                                  </span>
                                </div>
                              ))}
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
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
