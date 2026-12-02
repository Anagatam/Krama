import React, { useMemo, useState } from 'react';
import { Activity, BarChart3, GitBranch, Layers, Moon, Sun } from 'lucide-react';

type ChartTab = 'fan' | 'components' | 'horizon' | 'attribution';

export const KramaChartGallery: React.FC = () => {
  const [tab, setTab] = useState<ChartTab>('fan');
  const [dark, setDark] = useState<boolean>(true);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const fanData = useMemo(() => {
    const pts: Array<{
      i: number;
      label: string;
      actual: number | null;
      yhat: number;
      q25: number;
      q75: number;
      lo: number;
      hi: number;
      trend: number;
      outlier: boolean;
    }> = [];
    for (let i = 0; i < 90; i += 1) {
      const breakShift = i >= 46 ? 0.55 * (i - 46) : 0;
      const trend = 92 + 0.24 * i + breakShift;
      const seas = 5.2 * Math.sin((2 * Math.PI * i) / 7) + 2.6 * Math.cos((2 * Math.PI * i) / 28);
      const neural = 1.4 * Math.sin(i * 0.65);
      const yhat = trend + seas + neural;
      const hStep = Math.max(0, i - 59);
      const iqrHalf = 2.1 + hStep * 0.16;
      const outerHalf = 4.6 + hStep * 0.34;
      const isOutlier = i === 21 || i === 41;
      const actual =
        i < 60
          ? yhat + Math.sin(i * 2.1) * 1.4 + (isOutlier ? 21 : 0)
          : null;
      pts.push({
        i,
        label: i < 60 ? `T-${60 - i}` : `+${i - 59}d`,
        actual,
        yhat,
        q25: yhat - iqrHalf,
        q75: yhat + iqrHalf,
        lo: yhat - outerHalf,
        hi: yhat + outerHalf,
        trend,
        outlier: isOutlier,
      });
    }
    return pts;
  }, []);

  const weeklyProfile = useMemo(
    () => [
      { day: 'Mon', val: -2.4 },
      { day: 'Tue', val: -0.9 },
      { day: 'Wed', val: 1.2 },
      { day: 'Thu', val: 2.8 },
      { day: 'Fri', val: 4.9 },
      { day: 'Sat', val: 1.5 },
      { day: 'Sun', val: -4.1 },
    ],
    []
  );

  const horizonCurve = useMemo(() => {
    return Array.from({ length: 24 }, (_, idx) => {
      const h = (idx + 1) * 2;
      const krama = 1.15 + 0.042 * h + 0.18 * Math.sin(idx);
      const p90 = krama * 1.55 + 0.3;
      const legacy = 2.4 + 0.145 * h + 0.35 * Math.cos(idx);
      return { h, krama, p90, legacy };
    });
  }, []);

  const drivers = useMemo(
    () => [
      { name: 'Regressor: Promo Spend', val: 8.4, sign: '+' },
      { name: 'Neural AR Lag (t-1)', val: 6.1, sign: '+' },
      { name: 'Weekly Harmonic (Fri Peak)', val: 4.9, sign: '+' },
      { name: 'PELT Break Regime Δ Slope', val: 4.2, sign: '+' },
      { name: 'Holiday: Black Friday', val: 3.7, sign: '+' },
      { name: 'Lagged Weather Temp (t-2)', val: 2.9, sign: '-' },
      { name: 'Neural AR Lag (t-7)', val: 2.3, sign: '+' },
    ],
    []
  );

  const bg = dark ? 'bg-[#0F172A] text-slate-100 border-slate-800' : 'bg-white text-slate-900 border-slate-200';
  const subBar = dark ? 'bg-[#1E293B] border-slate-800' : 'bg-slate-50 border-slate-200';
  const muted = dark ? 'text-slate-400' : 'text-slate-500';
  const strokeGrid = dark ? '#334155' : '#E2E8F0';
  const textSvg = dark ? '#94A3B8' : '#64748B';

  const tabs: Array<{ id: ChartTab; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'fan', label: 'Quantile Fan & PELT Breaks', Icon: Activity },
    { id: 'components', label: 'Canonical Components + AR-Net', Icon: Layers },
    { id: 'horizon', label: 'Horizon Error & Skill Decay', Icon: GitBranch },
    { id: 'attribution', label: 'Driver & Lag Attribution', Icon: BarChart3 },
  ];

  // SVG scaling helpers for Tab 1 (Quantile Fan)
  const W = 820;
  const H = 290;
  const pad = { l: 48, r: 22, t: 22, b: 32 };
  const minY = 78;
  const maxY = 158;
  const xPos = (idx: number, total: number) =>
    pad.l + (idx / Math.max(total - 1, 1)) * (W - pad.l - pad.r);
  const yPos = (val: number) =>
    H - pad.b - ((val - minY) / (maxY - minY)) * (H - pad.t - pad.b);

  const buildPath = (coords: Array<[number, number]>) =>
    coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');

  const buildArea = (upper: Array<[number, number]>, lower: Array<[number, number]>) =>
    `${buildPath(upper)} ${[...lower]
      .reverse()
      .map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`)
      .join(' ')} Z`;

  const outerArea = buildArea(
    fanData.map((d) => [xPos(d.i, fanData.length), yPos(d.hi)]),
    fanData.map((d) => [xPos(d.i, fanData.length), yPos(d.lo)])
  );
  const iqrArea = buildArea(
    fanData.map((d) => [xPos(d.i, fanData.length), yPos(d.q75)]),
    fanData.map((d) => [xPos(d.i, fanData.length), yPos(d.q25)])
  );
  const yhatPath = buildPath(fanData.map((d) => [xPos(d.i, fanData.length), yPos(d.yhat)]));
  const trendPath = buildPath(fanData.map((d) => [xPos(d.i, fanData.length), yPos(d.trend)]));

  const activePoint = hoverIdx !== null ? fanData[hoverIdx] : fanData[76];

  return (
    <div className="trata-box-container mb-12">
      <div className={`rounded-[11px] border overflow-hidden transition-colors ${bg}`}>
        <div className={`px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 ${subBar}`}>
          <div>
            <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-indigo-400">
              KRAMA CHART ENGINE v1.0 · PLOTLY &amp; INTERACTIVE SUITE
            </div>
            <div className="text-xs mt-0.5 font-sans font-medium">
              Surpassing Prophet: Quantile Fans, Canonical Profiles, Horizon CV Decay &amp; Neural Lag Attribution
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-mono text-[11px] cursor-pointer transition-colors ${
                dark
                  ? 'bg-slate-900 border-slate-700 text-slate-200 hover:border-slate-500'
                  : 'bg-white border-slate-300 text-slate-800 hover:border-slate-400'
              }`}
            >
              {dark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-600" />}
              <span>{dark ? 'Light Theme' : 'Dark Theme'}</span>
            </button>
          </div>
        </div>

        {/* Chart Selector Tabs */}
        <div className={`px-5 py-2.5 border-b flex flex-wrap gap-2 ${subBar}`}>
          {tabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-mono text-[11px] cursor-pointer transition-all ${
                tab === id
                  ? 'bg-indigo-600 text-white font-semibold'
                  : dark
                    ? 'bg-slate-900/70 text-slate-300 hover:bg-slate-800'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Chart Viewport */}
        <div className="p-5 sm:p-6">
          {tab === 'fan' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 font-mono text-[11px]">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Forecast (yhat)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-2 rounded-xs bg-indigo-500/35" /> IQR Fan (q25–q75) + Conformal 90%
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rotate-45 bg-rose-500 inline-block" /> MAD Outlier (&gt;3.5σ)
                  </span>
                </div>
                <span className={muted}>
                  {activePoint.label} · yhat={activePoint.yhat.toFixed(1)} · [q25={activePoint.q25.toFixed(1)}, q75={activePoint.q75.toFixed(1)}]
                </span>
              </div>

              <svg
                viewBox={`0 0 ${W} ${H}`}
                className="w-full h-auto select-none"
                onMouseLeave={() => setHoverIdx(null)}
              >
                {/* Alternating Regime Shading */}
                <rect
                  x={pad.l}
                  y={pad.t}
                  width={xPos(46, fanData.length) - pad.l}
                  height={H - pad.t - pad.b}
                  fill={dark ? 'rgba(99,102,241,0.05)' : 'rgba(37,99,235,0.03)'}
                />
                <rect
                  x={xPos(46, fanData.length)}
                  y={pad.t}
                  width={W - pad.r - xPos(46, fanData.length)}
                  height={H - pad.t - pad.b}
                  fill={dark ? 'rgba(16,185,129,0.06)' : 'rgba(5,150,105,0.04)'}
                />

                {/* Grid */}
                {[90, 110, 130, 150].map((v) => (
                  <g key={v}>
                    <line x1={pad.l} y1={yPos(v)} x2={W - pad.r} y2={yPos(v)} stroke={strokeGrid} strokeDasharray="3 4" />
                    <text x={pad.l - 8} y={yPos(v) + 4} textAnchor="end" fontSize="10" fill={textSvg} fontFamily="monospace">
                      {v}
                    </text>
                  </g>
                ))}

                {/* Conformal + IQR Bands */}
                <path d={outerArea} fill={dark ? 'rgba(99,102,241,0.16)' : 'rgba(37,99,235,0.12)'} />
                <path d={iqrArea} fill={dark ? 'rgba(99,102,241,0.30)' : 'rgba(37,99,235,0.22)'} />

                {/* Trend & Point Forecast */}
                <path d={trendPath} fill="none" stroke="#EC4899" strokeWidth="1.6" strokeDasharray="5 4" />
                <path d={yhatPath} fill="none" stroke={dark ? '#818CF8' : '#2563EB'} strokeWidth="2.4" />

                {/* PELT Changepoint + Forecast Cutoff Markers */}
                <line
                  x1={xPos(46, fanData.length)}
                  y1={pad.t}
                  x2={xPos(46, fanData.length)}
                  y2={H - pad.b}
                  stroke="#F59E0B"
                  strokeDasharray="4 3"
                  strokeWidth="1.4"
                />
                <text x={xPos(46, fanData.length) + 5} y={pad.t + 12} fontSize="10" fill="#F59E0B" fontFamily="monospace">
                  PELT Break (Δ+0.55)
                </text>

                <line
                  x1={xPos(59, fanData.length)}
                  y1={pad.t}
                  x2={xPos(59, fanData.length)}
                  y2={H - pad.b}
                  stroke={dark ? '#CBD5E1' : '#475569'}
                  strokeDasharray="2 3"
                  strokeWidth="1.3"
                />
                <text x={xPos(59, fanData.length) + 5} y={pad.t + 26} fontSize="10" fill={textSvg} fontFamily="monospace">
                  Forecast Cutoff
                </text>

                {/* Actuals & Flagged MAD Outliers */}
                {fanData.map((d) => {
                  if (d.actual === null) return null;
                  const cx = xPos(d.i, fanData.length);
                  const cy = yPos(d.actual);
                  if (d.outlier) {
                    return (
                      <polygon
                        key={d.i}
                        points={`${cx},${cy - 5} ${cx + 5},${cy} ${cx},${cy + 5} ${cx - 5},${cy}`}
                        fill="#EF4444"
                        stroke={dark ? '#0F172A' : '#FFFFFF'}
                        strokeWidth="1"
                      />
                    );
                  }
                  return <circle key={d.i} cx={cx} cy={cy} r="2.5" fill={textSvg} opacity="0.75" />;
                })}

                {/* Interactive hover slices */}
                {fanData.map((d) => (
                  <rect
                    key={`hit-${d.i}`}
                    x={xPos(d.i, fanData.length) - 4}
                    y={pad.t}
                    width="9"
                    height={H - pad.t - pad.b}
                    fill="transparent"
                    onMouseEnter={() => setHoverIdx(d.i)}
                  />
                ))}
              </svg>
            </div>
          )}

          {tab === 'components' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Canonical Weekly Profile */}
              <div className={`p-4 rounded-xl border ${subBar}`}>
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-500 mb-3">
                  Canonical Weekly Profile (Mon → Sun)
                </div>
                <svg viewBox="0 0 360 150" className="w-full h-auto">
                  <line x1="30" y1="80" x2="340" y2="80" stroke={strokeGrid} strokeDasharray="3 3" />
                  <path
                    d={buildPath(
                      weeklyProfile.map((p, idx) => [45 + idx * 48, 80 - p.val * 10])
                    )}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="2.4"
                  />
                  {weeklyProfile.map((p, idx) => {
                    const cx = 45 + idx * 48;
                    const cy = 80 - p.val * 10;
                    return (
                      <g key={p.day}>
                        <circle cx={cx} cy={cy} r="4" fill="#10B981" />
                        <text x={cx} y="138" textAnchor="middle" fontSize="10" fill={textSvg} fontFamily="monospace">
                          {p.day}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Neural AR-Net Skip Correction */}
              <div className={`p-4 rounded-xl border ${subBar}`}>
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-violet-400 mb-3">
                  Skip-MLP Neural AR Correction (neural_ar)
                </div>
                <svg viewBox="0 0 360 150" className="w-full h-auto">
                  <line x1="25" y1="75" x2="345" y2="75" stroke={strokeGrid} strokeDasharray="3 3" />
                  <path
                    d={buildPath(
                      Array.from({ length: 40 }, (_, i) => [
                        28 + i * 8,
                        75 - (18 * Math.sin(i * 0.45) + 8 * Math.cos(i * 0.9)),
                      ])
                    )}
                    fill="none"
                    stroke="#8B5CF6"
                    strokeWidth="2.2"
                  />
                  <text x="28" y="138" fontSize="10" fill={textSvg} fontFamily="monospace">
                    Nonlinear AR Lags (t-1..t-7) + Cosine LR Decay
                  </text>
                </svg>
              </div>
            </div>
          )}

          {tab === 'horizon' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 font-mono text-[11px]">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5 text-emerald-400">● Krama Auto/Neural Median MAE</span>
                  <span className="inline-flex items-center gap-1.5 text-amber-400">⋯ Rolling p90 Envelope</span>
                  <span className="inline-flex items-center gap-1.5 text-rose-400">— Legacy L2 / ARIMA Horizon Drift</span>
                </div>
                <span className={muted}>Walk-Forward CV · Horizons h = 2..48d</span>
              </div>
              <svg viewBox={`0 0 ${W} 250`} className="w-full h-auto">
                {[2, 4, 6, 8, 10].map((v) => {
                  const y = 215 - (v / 10.5) * 185;
                  return (
                    <g key={v}>
                      <line x1="48" y1={y} x2={W - 20} y2={y} stroke={strokeGrid} strokeDasharray="3 4" />
                      <text x="40" y={y + 4} textAnchor="end" fontSize="10" fill={textSvg} fontFamily="monospace">
                        {v}
                      </text>
                    </g>
                  );
                })}
                <path
                  d={buildPath(
                    horizonCurve.map((d, i) => [55 + i * 32, 215 - (d.legacy / 10.5) * 185])
                  )}
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="2"
                />
                <path
                  d={buildPath(
                    horizonCurve.map((d, i) => [55 + i * 32, 215 - (d.p90 / 10.5) * 185])
                  )}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="1.6"
                  strokeDasharray="4 3"
                />
                <path
                  d={buildPath(
                    horizonCurve.map((d, i) => [55 + i * 32, 215 - (d.krama / 10.5) * 185])
                  )}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="2.5"
                />
                {horizonCurve
                  .filter((_, i) => i % 4 === 0)
                  .map((d, idx) => (
                    <text
                      key={d.h}
                      x={55 + idx * 4 * 32}
                      y="236"
                      textAnchor="middle"
                      fontSize="10"
                      fill={textSvg}
                      fontFamily="monospace"
                    >
                      +{d.h}d
                    </text>
                  ))}
              </svg>
            </div>
          )}

          {tab === 'attribution' && (
            <div className="space-y-2.5">
              {drivers.map((drv) => (
                <div key={drv.name} className="grid grid-cols-12 items-center gap-3 font-mono text-xs">
                  <div className="col-span-5 sm:col-span-4 truncate">{drv.name}</div>
                  <div className="col-span-5 sm:col-span-6 h-5 rounded-md bg-slate-800/40 overflow-hidden">
                    <div
                      className={`h-full rounded-md ${drv.sign === '+' ? 'bg-emerald-500' : 'bg-rose-500'}`}
                      style={{ width: `${Math.min(100, (drv.val / 9) * 100)}%` }}
                    />
                  </div>
                  <div className="col-span-2 text-right font-bold">
                    {drv.sign}
                    {drv.val.toFixed(1)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
