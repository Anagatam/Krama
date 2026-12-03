import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, ExternalLink, Heart } from 'lucide-react';
import { AppView } from '../data/kramaData';

interface FooterProps {
  onNavigateView: (view: AppView, focusId?: string) => void;
  onNavigateSection: (sectionId: string, focusId?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigateView,
  onNavigateSection,
}) => {
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  const linkCls =
    'text-slate-600 hover:text-slate-950 hover:translate-x-0.5 transition-all duration-150 block text-left cursor-pointer';

  return (
      <footer
        id="footer"
        className="scroll-mt-10 bg-[#FAF7F0] border-t border-slate-200/90 text-slate-600 text-xs pt-16 pb-10"
      >
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10">
          {/* 5-Column Enterprise Architecture Grid: Brand (2 cols) + 4 Curated Columns */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-2 md:grid-cols-6 gap-8 lg:gap-12 pb-12"
          >
            {/* Left Brand Section (2 cols) */}
            <div className="col-span-2 pr-0 md:pr-8 space-y-4">
              <motion.a
                href="#home"
                whileHover="hover"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateSection('home');
                }}
                className="inline-flex items-center gap-2.5 cursor-pointer"
              >
                <motion.span
                  variants={{ hover: { scale: 1.08, rotate: -4 } }}
                  transition={{ type: 'spring', stiffness: 450, damping: 20 }}
                  className="w-7 h-7 rounded-lg bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 flex items-center justify-center border border-black/10"
                >
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M2.5 11.5L6 8L8.5 10L13.5 4.5"
                      stroke="#FFFFFF"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="13.5" cy="4.5" r="2.6" fill="rgba(52, 211, 153, 0.3)" className="animate-pulse" />
                    <circle cx="13.5" cy="4.5" r="1.5" fill="#34D399" />
                  </svg>
                </motion.span>
                <span className="font-sans font-extrabold text-[20px] tracking-[-0.04em] text-slate-950">
                  Krama<span className="text-emerald-500">.</span>
                </span>
              </motion.a>

              <div className="space-y-4">
                <p className="text-[13px] text-slate-700 leading-relaxed max-w-sm font-sans">
                  Forecasting infrastructure built for complex time-series data. Powered by statistical modelling, multi-model ensembles, and uncertainty estimation.
                </p>
                <p className="text-[12.5px] text-slate-500 leading-relaxed max-w-sm font-sans">
                  Designed for enterprise forecasting across retail demand, energy systems, supply chains, financial operations, and quantitative finance.
                </p>
              </div>
            </div>

            {/* Col 1: Forecasting Models */}
            <div className="col-span-1">
              <h4 className="font-sans font-bold text-slate-950 text-[13.5px] tracking-tight mb-4">
                Forecasting Models
              </h4>
              <ul className="space-y-2.5 font-sans text-[13px]">
                {[
                  { label: 'AutoKrama & Neural AR-Net', focus: 'neural' },
                  { label: 'Structural MAP', focus: 'krama' },
                  { label: 'Kalman State-Space & UCM', focus: 'kalman' },
                  { label: 'BoostedKrama & Ridge AR', focus: 'auto_boosted' },
                  { label: 'Dynamic Theta & ETS', focus: 'theta' },
                  { label: 'Hierarchical & Intermittent', focus: 'hierarchical' },
                  { label: 'Foundation Adapter', focus: 'foundation' },
                ].map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => onNavigateView('models', item.focus)}
                      className={linkCls}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Col 2: Developers & Research */}
            <div className="col-span-1">
              <h4 className="font-sans font-bold text-slate-950 text-[13.5px] tracking-tight mb-4">
                Developers &amp; Research
              </h4>
              <ul className="space-y-2.5 font-sans text-[13px]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('docs')}
                    className={`${linkCls} font-medium`}
                  >
                    Documentation
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('api')}
                    className={linkCls}
                  >
                    API Reference
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('hero-demo')}
                    className={linkCls}
                  >
                    Interactive Demo
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('benchmarks')}
                    className={linkCls}
                  >
                    Benchmarks
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('research')}
                    className={linkCls}
                  >
                    Research Notes
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('releases')}
                    className={linkCls}
                  >
                    Release Notes
                  </button>
                </li>
                <li>
                  <a
                    href="https://github.com/Anagatam/Krama"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-950 hover:translate-x-0.5 transition-all duration-150"
                  >
                    <span>GitHub Repository</span>
                    <ExternalLink className="w-3 h-3 text-slate-400" />
                  </a>
                </li>
              </ul>
            </div>

            {/* Col 3: Solutions */}
            <div className="col-span-1">
              <h4 className="font-sans font-bold text-slate-950 text-[13.5px] tracking-tight mb-4">
                Solutions
              </h4>
              <ul className="space-y-2.5 font-sans text-[13px]">
                {[
                  { label: 'Retail & E-Commerce', focus: 'retail' },
                  { label: 'Energy Systems', focus: 'energy' },
                  { label: 'Demand Planning', focus: 'demand' },
                  { label: 'Supply Chain', focus: 'supply_chain' },
                  { label: 'Cloud & FinOps', focus: 'operations' },
                  { label: 'Quantitative Finance', focus: 'finance' },
                ].map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => onNavigateView('solutions', item.focus)}
                      className={linkCls}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Col 4: Company */}
            <div className="col-span-1">
              <h4 className="font-sans font-bold text-slate-950 text-[13.5px] tracking-tight mb-4">
                Company
              </h4>
              <ul className="space-y-2.5 font-sans text-[13px]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('company', 'krama')}
                    className={linkCls}
                  >
                    About Krama
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('company', 'anagatam')}
                    className={linkCls}
                  >
                    About Anagatam
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('contact')}
                    className={linkCls}
                  >
                    Contact &amp; Enquiries
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('enterprise')}
                    className={linkCls}
                  >
                    Enterprise Deployment
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateView('pricing')}
                    className={linkCls}
                  >
                    Pricing &amp; Plans
                  </button>
                </li>
              </ul>
            </div>
          </motion.div>

          {/* Thin Divider Above Legal & Bottom Colophon */}
          <div className="pt-7 border-t border-slate-200/90 relative flex flex-col lg:flex-row items-center justify-between gap-4 text-[12.5px] text-slate-600 font-sans">
            {/* Left: Copyright + Legal Links */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-2">
              <span className="text-slate-700 font-medium">
                &copy; {new Date().getFullYear()} Krama. All rights reserved.
              </span>
              <span className="hidden sm:inline text-slate-300">|</span>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigateView('privacy')}
                  className="text-slate-600 hover:text-slate-950 transition-colors cursor-pointer"
                >
                  Privacy
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateView('terms')}
                  className="text-slate-600 hover:text-slate-950 transition-colors cursor-pointer"
                >
                  Terms
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateView('security')}
                  className="text-slate-600 hover:text-slate-950 transition-colors cursor-pointer"
                >
                  Security
                </button>
              </div>
            </div>

            {/* Middle: Made with <pulsing heart> in India */}
            <div className="xl:absolute xl:left-1/2 xl:-translate-x-1/2 inline-flex items-center gap-1.5 text-slate-600 font-medium shrink-0">
              <span>Made with</span>
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 animate-pulse shrink-0 inline -mt-0.5" />
              <span>in India</span>
            </div>

            {/* Right: Social Links + Back to Top */}
            <div className="flex items-center justify-center lg:justify-end gap-4 shrink-0">
              <a
                href="https://github.com/Anagatam/Krama"
                target="_blank"
                rel="noreferrer"
                className="text-slate-600 hover:text-slate-950 transition-colors font-medium"
              >
                GitHub
              </a>
              <a
                href="https://www.linkedin.com/company/anagatam/"
                target="_blank"
                rel="noreferrer"
                className="text-slate-600 hover:text-slate-950 transition-colors font-medium"
              >
                LinkedIn
              </a>
              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white hover:border-slate-950 hover:text-slate-950 text-slate-700 transition-colors cursor-pointer font-medium text-[12px] group"
                title="Back to top"
              >
                <ArrowUp className="w-3.5 h-3.5 group-hover:-translate-y-0.5 transition-transform" />
                <span>Top</span>
              </button>
            </div>
          </div>
        </div>
      </footer>
  );
};
