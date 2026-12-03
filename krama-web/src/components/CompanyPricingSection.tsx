import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Check, Copy, Mail } from 'lucide-react';
import { AppView, PRICING_PLANS } from '../data/kramaData';
import { Reveal } from './Reveal';
import { SectionStatusLight } from './SectionStatusLight';
import { AnimatedGridCubes } from './AnimatedGridCubes';

interface CompanyPricingSectionProps {
  onNavigateView: (view: AppView) => void;
}

export const CompanyPricingSection: React.FC<CompanyPricingSectionProps> = ({
  onNavigateView,
}) => {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');
  const [copiedEmail, setCopiedEmail] = useState(false);

  const copyEmail = () => {
    navigator.clipboard.writeText('team@anagatam.dev');
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1600);
  };

  return (
    <section
      id="company"
      className="scroll-mt-20 py-20 sm:py-24 bg-[#F4EFE4]"
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10">
        {/* Centered Header + Clean Billing Pill */}
        <Reveal>
          <div className="text-left sm:text-center max-w-3xl mx-auto mb-12">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-mono uppercase tracking-wider text-slate-600 mb-4">
              <SectionStatusLight sectionId="company" />
              05 / COMPANY &amp; PRICING
            </div>
            <h2 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl text-[#111111] tracking-[-0.03em] leading-[1.12] [text-wrap:balance] max-w-2xl sm:mx-auto mb-3.5">
              Start open core. Scale to enterprise cloud.
            </h2>
            <p className="text-[16px] sm:text-[18px] text-slate-600 leading-relaxed [text-wrap:balance] max-w-xl sm:mx-auto mb-7">
              Run the Apache-2.0 Python SDK locally for free, or upgrade to managed API quotas and isolated VPC enclaves.
            </p>

            {/* Clean Segmented Billing Toggle */}
            <div className="inline-flex items-center p-1 rounded-full bg-white border border-slate-200/90">
              {(
                [
                  { id: 'monthly', label: 'Monthly' },
                  { id: 'annual', label: 'Annual · Save 20%' },
                ] as const
              ).map((opt) => {
                const active = billing === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBilling(opt.id)}
                    className={`relative px-4 py-1.5 rounded-full font-mono text-[11px] transition-colors cursor-pointer focus:outline-none ${
                      active
                        ? 'text-white font-semibold'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="billingPill"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-full bg-slate-950"
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </Reveal>

        {/* Row 1: 2 Calm, Airy, High-Craft White Pricing Cards (Krama Open & Krama Pro) */}
        <Reveal delay={60}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {PRICING_PLANS.map((plan) => {
              const isPro = plan.id === 'pro';
              const displayPrice =
                isPro && billing === 'annual' ? '$2.40' : plan.price;
              const displayInr =
                isPro && billing === 'annual' ? '₹200' : plan.inrPrice;
              const displayCadence =
                isPro && billing === 'annual'
                  ? '/ mo · billed annually'
                  : plan.cadence;

              return (
                <div
                  key={plan.id}
                  className="trata-box-container flex flex-col"
                >
                  <div className="trata-box p-7 sm:p-8 flex-1 flex flex-col justify-between transition-colors duration-200">
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <h3 className="font-sans font-bold text-lg text-slate-950">
                        {plan.name}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-medium border ${
                          isPro
                            ? 'bg-slate-950 border-slate-950 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      >
                        {plan.badge}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-2.5 flex-wrap mb-4">
                      <AnimatePresence mode="wait">
                        <motion.span
                          key={`${plan.id}-${displayPrice}`}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.16 }}
                          className="font-sans font-bold text-4xl text-slate-950 tracking-[-0.03em] tabular-nums"
                        >
                          {displayPrice}
                        </motion.span>
                      </AnimatePresence>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100/90 border border-slate-200/80 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                        {displayInr} INR
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        {displayCadence}
                      </span>
                    </div>

                    <p className="text-[13.5px] text-slate-600 leading-relaxed md:min-h-[68px] pb-5 mb-6 border-b border-slate-100">
                      {plan.description}
                    </p>

                    <ul className="space-y-3 mb-8">
                      {plan.limits.map((lim) => (
                        <li
                          key={lim}
                          className="flex items-start gap-2.5 text-[13.5px] text-slate-700"
                        >
                          <Check
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              isPro ? 'text-emerald-600' : 'text-slate-400'
                            }`}
                          />
                          <span>{lim}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigateView('signup')}
                    className={`w-full py-2.5 px-5 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-200 cursor-pointer ${
                      isPro
                        ? 'krama-shimmer-btn bg-slate-950 text-white hover:bg-slate-800'
                        : 'bg-slate-50 border border-slate-200 text-slate-900 hover:bg-slate-950 hover:text-white hover:border-slate-950'
                    }`}
                  >
                    <span>{`Get ${plan.name}`}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>

        {/* Row 2: Calm Split Company & Enterprise Strip */}
        <Reveal delay={100}>
          <div className="mt-6 trata-box-container">
            <div className="trata-box p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Engineered by Anagatam · India
              </div>
              <h3 className="font-sans font-bold text-2xl sm:text-[26px] text-slate-950 tracking-[-0.02em] mb-2.5">
                Reproducible forecasting, built to audit.
              </h3>
              <p className="text-[14px] text-slate-600 leading-relaxed max-w-2xl mb-5">
                Our mission is replacing brittle black-box forecasting pipelines with fast, verifiable statistical solvers and auditable APIs. Reach out directly for air-gapped VPCs or custom SLA quotas.
              </p>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11.5px] text-slate-600">
                <span>Apache-2.0 Core</span>
                <span className="text-slate-300">/</span>
                <span>VPC &amp; Air-Gapped Ready</span>
                <span className="text-slate-300">/</span>
                <span>SHA-256 Governance Ledger</span>
              </div>
            </div>

            <div className="lg:col-span-5 lg:border-l lg:border-slate-100 lg:pl-8 flex flex-col gap-4">
              <div className="px-4 py-3 rounded-xl bg-slate-50/80 border border-slate-200/80 flex items-center justify-between gap-3 font-mono text-xs">
                <span className="inline-flex items-center gap-2 text-slate-900 font-medium truncate">
                  <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="truncate">team@anagatam.dev</span>
                </span>
                <button
                  type="button"
                  onClick={copyEmail}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:border-slate-300 text-[10.5px] font-medium text-slate-700 shrink-0 cursor-pointer transition-colors"
                >
                  {copiedEmail ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>{copiedEmail ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigateView('signup')}
                  className="krama-shimmer-btn flex-1 bg-slate-950 hover:bg-slate-800 text-white font-semibold py-2.5 px-5 rounded-full text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Start Free Workspace</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateView('pricing')}
                  className="px-5 py-2.5 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-900 cursor-pointer transition-colors"
                >
                  Full Plan Details
                </button>
              </div>
            </div>
            </div>
          </div>
        </Reveal>

        {/* Row 3: Dark Isometric Grid Cube Showcase Banner (above Footer) */}
        <Reveal delay={140}>
          <div className="mt-8 trata-box-container">
            <div className="relative overflow-hidden p-8 sm:p-12 rounded-[11px] bg-[#05070B] text-white flex flex-col lg:flex-row items-center justify-between gap-8 border border-slate-800 min-h-[245px] select-none">
            <AnimatedGridCubes theme="dark" />
            <div className="relative z-10 max-w-xl">
              <h3 className="font-sans font-bold text-2xl sm:text-3xl tracking-tight text-white">
                The Mathematics of Calibrated Forecasting
              </h3>
              <p className="mt-2.5 text-sm sm:text-[15px] text-slate-300 leading-relaxed">
                Explore what Krama computes in milliseconds — from ensemble weighting and split conformal intervals to PELT break detection, Skip-MLP AR-Net, and L-BFGS-B optimization.
              </p>
            </div>
            {/* Spacer container reserving right-side visual depth stage */}
            <div className="hidden lg:block w-[400px] h-[120px] shrink-0 pointer-events-none" />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
