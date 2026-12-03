import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  FileCode2,
  Layers,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  AppView,
  BENCHMARKS,
} from '../data/kramaData';
import { AnimatedGridCubes } from './AnimatedGridCubes';
import { CompanyPricingSection } from './CompanyPricingSection';
import { ForecastManifoldCanvas, SimPoint } from './ForecastManifoldCanvas';
import { PlatformFlipCards } from './PlatformFlipCards';
import { Reveal } from './Reveal';
import { SectionStatusLight } from './SectionStatusLight';
import { SolutionsSection } from './SolutionsSection';

interface HomeSectionsProps {
  onNavigateView: (view: AppView, focusId?: string) => void;
  onScrollSection: (id: string, focusId?: string) => void;
  focusedSolutionId?: string | null;
  focusNonce?: number;
}

export const HomeSections: React.FC<HomeSectionsProps> = ({
  onNavigateView,
  onScrollSection,
  focusedSolutionId = null,
  focusNonce = 0,
}) => {
  const [copiedInstall, setCopiedInstall] = useState(false);

  // Section 01 Demo state
  const [demoMode, setDemoMode] = useState<'KRAMA' | 'LEGACY'>('KRAMA');
  const [demoBreak, setDemoBreak] = useState(true);
  const [demoShock, setDemoShock] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Section 04 Resources state
  const [benchScope, setBenchScope] = useState<'all' | 'production' | 'stress'>('all');

  const filteredBenchmarks = BENCHMARKS.filter((b) =>
    benchScope === 'all' ? true : b.suite === benchScope
  );

  const historyCount = 68;
  const demoSeries: SimPoint[] = useMemo(() => {
    const horizon = 32;
    const total = historyCount + horizon;
    const out: SimPoint[] = [];
    const breakIdx = 48;
    const spikeSet = new Set([18, 37, 56]);

    for (let i = 0; i < total; i += 1) {
      const seasonal =
        4.6 * Math.sin((2 * Math.PI * i) / 7) + 2.1 * Math.cos((2 * Math.PI * i) / 21);
      let trueTrend = 100 + 0.34 * i;
      let kramaTrend = trueTrend;
      let legacyTrend = trueTrend;

      if (demoBreak && i >= breakIdx) {
        trueTrend = 116.32 + 0.96 * (i - breakIdx);
        kramaTrend = 116.32 + 0.93 * (i - breakIdx);
        legacyTrend = 116.32 + 0.35 * (i - breakIdx);
      }

      const kramaHat = kramaTrend + seasonal;
      let legacyHat = legacyTrend + seasonal;
      if (demoShock) legacyHat += 7.8 + 0.14 * i;

      const isBreak = demoBreak && i === breakIdx;
      const isSpike = demoShock && spikeSet.has(i) && i < historyCount;
      const observed =
        i < historyCount
          ? trueTrend + seasonal + Math.sin(i * 1.9) * 1.3 + (isSpike ? 36 : 0)
          : undefined;
      const stepAhead = Math.max(0, i - historyCount + 1);
      const half = 3.9 + stepAhead * 0.31;

      out.push({
        t: i,
        label: i < historyCount ? `d-${historyCount - i}` : `+${stepAhead}d`,
        observed,
        kramaHat,
        kramaLower: kramaHat - half,
        kramaUpper: kramaHat + half,
        legacyHat,
        isBreak,
        isSpike,
      });
    }
    return out;
  }, [demoBreak, demoShock]);

  const copyText = (txt: string) => {
    navigator.clipboard.writeText(txt);
    setCopiedInstall(true);
    setTimeout(() => setCopiedInstall(false), 1600);
  };

  return (
    <main className="bg-[#FAF7F0]">
      {/* ══════════════════════════════════════════════════════════════════
          01. HOME (Centered Architectural Header Banner + Live Visual Demo)
         ══════════════════════════════════════════════════════════════════ */}
      <section
        id="home"
        className="relative border-b border-slate-200/80 bg-[#FAF7F0] overflow-hidden"
      >
        {/* Animated 56px grid cubes moving slowly in and out + soft top atmospheric glow */}
        <AnimatedGridCubes />
        <div className="animate-glow-breathe absolute inset-x-0 top-0 h-[420px] pointer-events-none bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(79,70,229,0.07),transparent_70%)]" />

        <div className="relative max-w-6xl mx-auto px-6 sm:px-8 lg:px-10 pt-14 sm:pt-20 pb-16 z-10">
          {/* Centered Header Banner */}
          <div className="max-w-3xl mx-auto text-center mb-12 sm:mb-14">
            <button
              type="button"
              onClick={() => onScrollSection('resources')}
              className="animate-hero-1 inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-slate-50 border border-slate-200/90 hover:border-slate-300 text-[11.5px] font-mono text-slate-600 mb-6 transition-colors cursor-pointer shadow-2xs"
            >
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="font-semibold text-slate-900">Krama v1.0</span>
              <span className="text-slate-300">|</span>
              <span>6.2x lower MAE across retail, energy &amp; regime shifts</span>
              <ArrowRight className="w-3 h-3 text-slate-400" />
            </button>

            <h1 className="animate-hero-2 font-sans font-bold text-[42px] sm:text-[58px] lg:text-[66px] tracking-[-0.035em] text-slate-900 leading-[1.05] mb-5">
              Time-series forecasting
              <br />
              <span className="bg-gradient-to-r from-slate-900 via-indigo-900 to-slate-800 bg-clip-text text-transparent">
                built for volatility.
              </span>
            </h1>

            <p className="animate-hero-3 font-sans text-slate-600 text-[16.5px] sm:text-[18.5px] max-w-2xl mx-auto leading-[1.62] mb-8">
              <span className="text-slate-900 font-medium">
                Regularized state-space modeling, 4-model ensembles, and split conformal intervals.
              </span>{' '}
              Adapt to structural breaks automatically from local Python or hosted SaaS.
            </p>

            <div className="animate-hero-4 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigateView('signup')}
                className="krama-shimmer-btn inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-6 py-3 rounded-lg text-[14px] font-semibold shadow-sm cursor-pointer"
              >
                <span>Get Started</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateView('signin')}
                className="px-5 py-3 rounded-lg border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-[14px] font-medium text-slate-700 transition-colors cursor-pointer"
              >
                Sign In to App
              </button>

              <button
                type="button"
                onClick={() => copyText('pip install krama-forecast')}
                className="hidden sm:inline-flex items-center gap-2 px-4 py-3 rounded-lg text-[12px] font-mono text-slate-700 bg-slate-50 border border-slate-200 hover:border-slate-300 hover:bg-white transition-all cursor-pointer"
              >
                <span className="text-indigo-500 font-semibold">$</span>
                <span>pip install krama-forecast</span>
                {copiedInstall ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
            </div>
          </div>

          {/* Framed Interactive Product Showcase Card */}
          <div id="hero-demo" className="scroll-mt-24 trata-box-container animate-hero-card">
            <div className="trata-box group overflow-hidden">
            <div className="px-4 sm:px-5 py-3 bg-slate-50/90 border-b border-slate-200/90 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3.5">
                <div className="flex items-center gap-2 select-none" aria-hidden="true">
                  <span className="w-3 h-3 rounded-full bg-slate-300/85 border border-slate-300 transition-all duration-200 group-hover:bg-[#FF5F56] group-hover:border-[#E0443E] group-hover:shadow-[0_0_8px_rgba(255,95,86,0.35)]" />
                  <span className="w-3 h-3 rounded-full bg-slate-300/85 border border-slate-300 transition-all duration-200 delay-[35ms] group-hover:bg-[#FFBD2E] group-hover:border-[#DEA123] group-hover:shadow-[0_0_8px_rgba(255,189,46,0.35)]" />
                  <span className="w-3 h-3 rounded-full bg-slate-300/85 border border-slate-300 transition-all duration-200 delay-[70ms] group-hover:bg-[#27C93F] group-hover:border-[#1AAB29] group-hover:shadow-[0_0_8px_rgba(39,201,63,0.35)]" />
                </div>
                <span className="hidden sm:inline-block h-4 w-px bg-slate-200/90" aria-hidden="true" />
                <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/75 border border-slate-200/80 font-mono text-[11px]">
                  <button
                    type="button"
                    onClick={() => setDemoMode('LEGACY')}
                    className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                      demoMode === 'LEGACY'
                        ? 'bg-white text-rose-600 font-semibold shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Legacy L2 Baseline
                  </button>
                  <button
                    type="button"
                    onClick={() => setDemoMode('KRAMA')}
                    className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                      demoMode === 'KRAMA'
                        ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Krama MAP + Conformal
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDemoBreak((v) => !v)}
                  className={`px-3 py-1 rounded-md font-mono text-[11px] font-medium border transition-colors cursor-pointer ${
                    demoBreak
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  {demoBreak ? 'PELT Break Active' : 'Inject Break'}
                </button>
                <button
                  type="button"
                  onClick={() => setDemoShock((v) => !v)}
                  className={`px-3 py-1 rounded-md font-mono text-[11px] font-medium border transition-colors cursor-pointer ${
                    demoShock
                      ? 'bg-rose-600 border-rose-600 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {demoShock ? '+4σ Outliers On' : 'Inject +4σ Outliers'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoBreak(true);
                    setDemoShock(false);
                    setDemoMode('KRAMA');
                  }}
                  className="p-1.5 rounded-md bg-white border border-slate-200 text-slate-500 hover:text-slate-900 cursor-pointer"
                  title="Reset visual demo"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <ForecastManifoldCanvas
              series={demoSeries}
              historyCount={historyCount}
              mode={demoMode}
              shockActive={demoShock}
              breakActive={demoBreak}
              scenarioTitle="REGIME BREAK & CONFORMAL DEMO"
              hoveredIdx={hoveredIdx}
              onHoverIdx={setHoveredIdx}
            />

            {/* Integrated 4-Column Metric Bar */}
            <div className="border-t border-slate-200/90 bg-slate-50/85 grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-slate-200/90">
              {[
                { val: '6.2x', label: 'Lower MAE across demand & break tests' },
                { val: '4.1x', label: 'Faster fit vs Legacy L2 Baseline' },
                { val: '90.0%', label: 'Split Conformal Coverage' },
                { val: 'Zero', label: 'C++ / Stan build dependencies' },
              ].map((stat) => (
                <div key={stat.label} className="px-5 py-3.5 flex items-baseline gap-2.5">
                  <span className="font-mono font-bold text-sm text-slate-900">{stat.val}</span>
                  <span className="text-[12px] text-slate-600 truncate">{stat.label}</span>
                </div>
              ))}
            </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          02. PLATFORM OVERVIEW — What Krama Does
         ══════════════════════════════════════════════════════════════════ */}
      <section
        id="platform"
        className="scroll-mt-20 py-20 sm:py-24 border-b border-dotted border-black/20 bg-[#FAF7F0]"
      >
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10">
          <div className="text-left sm:text-center max-w-3xl mx-auto mb-12">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-[11px] font-mono uppercase tracking-wider text-slate-600 mb-4">
              <SectionStatusLight sectionId="platform" />
              02 / PLATFORM OVERVIEW
            </div>
            <h2 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl text-[#111111] tracking-[-0.03em] leading-[1.12] [text-wrap:balance] max-w-2xl sm:mx-auto mb-3.5">
              From noisy series to calibrated forecasts.
            </h2>
            <p className="text-[16px] sm:text-[18px] text-slate-600 leading-relaxed [text-wrap:balance] max-w-xl sm:mx-auto">
              One pure-Python engine that isolates outliers, spots structural breaks, and ships validated forecasts.
            </p>
          </div>

          <PlatformFlipCards />
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          03. SOLUTIONS (Finance, Retail, Energy, Demand, Supply Chain, Ops)
         ══════════════════════════════════════════════════════════════════ */}
      <SolutionsSection
        onNavigateView={onNavigateView}
        focusedId={focusedSolutionId}
        focusNonce={focusNonce}
      />

      {/* ══════════════════════════════════════════════════════════════════
          04. RESOURCES (Benchmarks, Documentation, API & Research)
         ══════════════════════════════════════════════════════════════════ */}
      <section
        id="resources"
        className="scroll-mt-20 py-20 sm:py-24 border-b border-dotted border-black/20 bg-[#FAF7F0]"
      >
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10 space-y-8">
          <Reveal>
            <div className="text-left sm:text-center max-w-3xl mx-auto mb-12">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-[11px] font-mono uppercase tracking-wider text-slate-600 mb-4">
                <SectionStatusLight sectionId="resources" />
                04 / RESOURCES
              </div>
              <h2 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl text-[#111111] tracking-[-0.03em] leading-[1.12] [text-wrap:balance] max-w-2xl sm:mx-auto mb-3.5">
                Empirical benchmarks, research &amp; SDK guides.
              </h2>
              <p className="text-[16px] sm:text-[18px] text-slate-600 leading-relaxed [text-wrap:balance] max-w-xl sm:mx-auto">
                Compare holdout accuracy against legacy baselines, read mathematical specs, and integrate Krama in minutes.
              </p>
            </div>
          </Reveal>

          {/* Empirical Benchmark Table */}
          <Reveal delay={90}>
            <div className="trata-box-container">
            <div className="trata-box overflow-hidden">
              <div className="px-6 py-4 border-b border-[#EAEAEA] bg-[#FAFBFD] flex flex-wrap items-center justify-between gap-4">
                <div className="font-mono text-xs font-bold uppercase tracking-wider text-black">
                  Out-of-Sample Accuracy: Krama vs Legacy L2 Baseline
                </div>
                <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-[#D6D9DE] text-xs font-mono">
                  {(
                    [
                      ['all', 'All Suites'],
                      ['production', 'Production Series'],
                      ['stress', 'Stress Regimes'],
                    ] as const
                  ).map(([scope, label]) => (
                    <button
                      key={scope}
                      type="button"
                      onClick={() => setBenchScope(scope)}
                      className={`px-3 py-1 rounded transition-all cursor-pointer ${
                        benchScope === scope
                          ? 'bg-black text-white font-bold'
                          : 'text-[#666666] hover:text-black'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => onNavigateView('benchmarks')}
                    className="ml-1 px-3 py-1 rounded bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Charts &amp; Benchmarks →
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EAEAEA] text-[11px] font-mono font-bold text-[#888888] uppercase bg-white">
                      <th className="py-3.5 px-6">Domain / Series</th>
                      <th className="py-3.5 px-6">Configuration</th>
                      <th className="py-3.5 px-6">Krama MAE</th>
                      <th className="py-3.5 px-6">Legacy L2 MAE</th>
                      <th className="py-3.5 px-6">Runtime</th>
                      <th className="py-3.5 px-6">Verified Gain</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F0F0] text-xs font-mono">
                    {filteredBenchmarks.map((row) => (
                      <tr key={row.name} className="bg-white hover:bg-[#FAFAFA]">
                        <td className="py-3.5 px-6 font-bold text-black">{row.name}</td>
                        <td className="py-3.5 px-6 text-[#666666]">{row.engine}</td>
                        <td className="py-3.5 px-6 font-bold text-black bg-[#FFF3B0]">{row.kramaMae}</td>
                        <td className="py-3.5 px-6 text-[#666666]">{row.baselineMae}</td>
                        <td className="py-3.5 px-6 text-[#555555]">{row.speed}</td>
                        <td className="py-3.5 px-6">
                          <span className="inline-flex px-2 py-0.5 rounded bg-black text-white text-[11px] font-semibold">
                            {row.delta}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            </div>
          </Reveal>

          {/* Docs & Research Subpage Gateways */}
          <Reveal delay={140}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              <div className="trata-box-container flex flex-col">
                <div className="trata-box p-7 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between font-mono text-[11px] text-[#888888] mb-3">
                      <span>DOCUMENTATION &amp; API</span>
                      <FileCode2 className="w-4 h-4 text-black" />
                    </div>
                    <h3 className="font-sans font-bold text-xl text-[#111111] mb-2">
                      Python Quickstarts &amp; REST Endpoints
                    </h3>
                    <p className="text-[13.5px] text-[#555555] mb-5">
                      Copyable examples covering{' '}
                      <code className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[12px] text-slate-900">
                        .fit()
                      </code>
                      , ensemble blending, backtesting, and multi-tenant FastAPI auth.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateView('docs')}
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-black hover:underline cursor-pointer"
                  >
                    <span>Open Documentation</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="trata-box-container flex flex-col">
                <div className="trata-box p-7 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between font-mono text-[11px] text-[#888888] mb-3">
                      <span>RESEARCH &amp; METHODOLOGY</span>
                      <BookOpen className="w-4 h-4 text-black" />
                    </div>
                    <h3 className="font-sans font-bold text-xl text-[#111111] mb-2">
                      Mathematical Specifications &amp; Papers
                    </h3>
                    <p className="text-[13.5px] text-[#555555] mb-5">
                      Technical monographs on L-BFGS-B MAP state-space optimization, PELT break detection, and split conformal bounds.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateView('research')}
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-black hover:underline cursor-pointer"
                  >
                    <span>Read Research Notes</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          05. COMPANY (About, Vision, Pricing Tiers & Enterprise Enquiries)
         ══════════════════════════════════════════════════════════════════ */}
      <CompanyPricingSection onNavigateView={onNavigateView} />
    </main>
  );
};
