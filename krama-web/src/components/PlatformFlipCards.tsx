import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Layers, SlidersHorizontal } from 'lucide-react';

interface PlatformCardData {
  kicker: string;
  title: string;
  summary: string;
  file: string;
  badge: string;
  badgeCls: string;
  rows: { key: string; value: string; accent?: string }[];
  footerNote: string;
  FooterIcon: React.ComponentType<{ className?: string }>;
  footerIconCls: string;
}

const PLATFORM_CARDS: PlatformCardData[] = [
  {
    kicker: '01 / INGEST & BREAKS',
    title: 'Sanitize & isolate regime breaks',
    summary:
      'Parses irregular calendars, shields trend slopes from ±4σ outliers with Pseudo-Huber loss, and locates structural shifts in O(n) time.',
    file: 'ingest_pelt.py',
    badge: 'SANITIZE',
    badgeCls: 'text-slate-900 bg-black/5 border-black/10',
    rows: [
      { key: 'Series Guard', value: 'Pandas · Polars · Gaps' },
      { key: 'Outlier Shield', value: 'MAD ±4σ · Pseudo-Huber' },
      { key: 'Changepoints', value: 'Exact O(n) PELT · BinSeg' },
    ],
    footerNote: 'Calendar · Outliers · Structural breaks',
    FooterIcon: Layers,
    footerIconCls: 'text-slate-900',
  },
  {
    kicker: '02 / ENSEMBLE SOLVERS',
    title: 'Fit fast multi-model ensembles',
    summary:
      'Runs AutoKrama, Kalman State-Space, Neural AR-Net, BoostedKrama, Theta, and ETS in pure NumPy/SciPy with zero C++ compiles.',
    file: 'ensemble.py',
    badge: 'SOLVE',
    badgeCls: 'text-emerald-800 bg-emerald-50 border-emerald-200',
    rows: [
      { key: 'Neural & AutoML', value: 'Skip-MLP AR-Net · AutoKrama', accent: 'text-emerald-700' },
      { key: 'Boosted & Map', value: 'HistGBDT · L-BFGS-B · ETS' },
      { key: 'Supply Chain', value: 'SBA/TSB · Hierarchical MinT' },
    ],
    footerNote: 'Glocal Multi-Series · Pinball Quantiles',
    FooterIcon: SlidersHorizontal,
    footerIconCls: 'text-emerald-600',
  },
  {
    kicker: '03 / CALIBRATION & API',
    title: 'Validate & serve in production',
    summary:
      'Runs expanding backtests, reconciles hierarchies, and serves single, global, & MinT forecasts via FastAPI /v1 with SHA-256 logs.',
    file: 'api_v1.py',
    badge: 'VERIFY',
    badgeCls: 'text-indigo-800 bg-indigo-50 border-indigo-200',
    rows: [
      { key: 'Intervals', value: 'Pinball + Split Conformal', accent: 'text-indigo-700' },
      { key: 'Backtesting', value: 'Expanding · Walk-Forward' },
      { key: 'Production Stack', value: '/v1/global · MinT · SHA-256' },
    ],
    footerNote: 'Backtests · Coverage · Governance',
    FooterIcon: CheckCircle2,
    footerIconCls: 'text-indigo-600',
  },
];

const STATIC_CORNER_SURFACE =
  'radial-gradient(280px circle at 32px 24px, rgba(16, 185, 129, 0.13), rgba(99, 102, 241, 0.085) 48%, transparent 80%)';
const STATIC_CORNER_BORDER =
  'radial-gradient(230px circle at 32px 24px, rgba(16, 185, 129, 0.62), rgba(99, 102, 241, 0.38) 54%, transparent 78%)';

const InsetPlatformCard: React.FC<{
  card: PlatformCardData;
  index: number;
}> = ({ card, index }) => {
  const FooterIcon = card.FooterIcon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
      className="trata-box-container group flex flex-col"
    >
      <div className="trata-box relative flex-1 flex flex-col justify-between overflow-hidden">
        {/* Hover-only emerald-to-indigo corner border highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[11px] p-[1.5px] z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out"
          style={{
            background: STATIC_CORNER_BORDER,
            WebkitMask:
              'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
          }}
        />

        {/* Hover-only soft emerald-to-indigo corner surface glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[11px] z-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out"
          style={{ background: STATIC_CORNER_SURFACE }}
        />

        {/* Top Editorial Copy */}
        <div className="relative z-10 p-7 sm:p-8 pb-6">
          <div className="text-[11px] font-mono uppercase tracking-widest font-semibold text-slate-900 mb-3">
            {card.kicker}
          </div>
          <h3 className="font-sans font-bold text-[22px] sm:text-[24px] text-[#111111] tracking-[-0.025em] leading-[1.2] mb-3">
            {card.title}
          </h3>
          <p className="text-[14px] sm:text-[14.5px] text-slate-600 leading-relaxed font-normal lg:min-h-[72px]">
            {card.summary}
          </p>
        </div>

        {/* Bottom Inset Miniature Architectural Window */}
        <div className="relative z-10 ml-7 sm:ml-10 mt-1 border-t border-l border-black/[0.09] rounded-tl-xl bg-[#FAFAFC]/95 p-4 sm:p-5">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-black/[0.06]">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300/90 transition-all duration-200 group-hover:bg-[#FF5F56] group-hover:scale-110" />
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300/90 transition-all duration-200 delay-[35ms] group-hover:bg-[#FFBD2E] group-hover:scale-110" />
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300/90 transition-all duration-200 delay-[70ms] group-hover:bg-[#27C93F] group-hover:scale-110" />
              <span className="ml-1.5 text-[11px] font-mono text-slate-500">
                {card.file}
              </span>
            </div>
            <span
              className={`text-[9.5px] font-mono font-bold px-2 py-0.5 rounded border ${card.badgeCls}`}
            >
              {card.badge}
            </span>
          </div>

          <div className="space-y-2.5">
            <div className="bg-white border border-black/[0.08] rounded-lg p-2.5 divide-y divide-black/[0.05] text-[11px] font-mono">
              {card.rows.map((r, rIdx) => (
                <div
                  key={r.key}
                  className={`flex justify-between items-center gap-2 ${
                    rIdx === 0
                      ? 'pb-1.5'
                      : rIdx === card.rows.length - 1
                        ? 'pt-1.5'
                        : 'py-1.5'
                  }`}
                >
                  <span className="text-slate-500 shrink-0">{r.key}</span>
                  <span
                    className={`font-semibold text-right truncate ${
                      r.accent || 'text-slate-900'
                    }`}
                  >
                    {r.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-1.5 pt-1 text-[10.5px] font-mono text-slate-600">
              <FooterIcon className={`w-3.5 h-3.5 shrink-0 ${card.footerIconCls}`} />
              <span className="font-medium text-slate-700 truncate">
                {card.footerNote}
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export const PlatformFlipCards: React.FC = () => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-7 items-stretch">
      {PLATFORM_CARDS.map((card, idx) => (
        <InsetPlatformCard key={card.kicker} card={card} index={idx} />
      ))}
    </div>
  );
};
