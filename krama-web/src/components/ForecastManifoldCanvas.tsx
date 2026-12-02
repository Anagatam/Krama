import React, { useEffect, useRef } from 'react';

export interface SimPoint {
  t: number;
  label: string;
  observed?: number;
  kramaHat: number;
  kramaLower: number;
  kramaUpper: number;
  legacyHat: number;
  isBreak?: boolean;
  isSpike?: boolean;
}

interface KineticParticle {
  tNorm: number;
  yOffsetNorm: number;
  speed: number;
  size: number;
  alpha: number;
}

interface ForecastManifoldCanvasProps {
  series: SimPoint[];
  historyCount: number;
  mode: 'KRAMA' | 'LEGACY';
  shockActive: boolean;
  breakActive: boolean;
  scenarioTitle: string;
  hoveredIdx: number | null;
  onHoverIdx: (idx: number | null) => void;
}

const PLOT_PAD = { top: 20, right: 24, bottom: 34, left: 50 };
const CANVAS_HEIGHT = 336;

export const ForecastManifoldCanvas: React.FC<ForecastManifoldCanvasProps> = ({
  series,
  historyCount,
  mode,
  shockActive,
  breakActive,
  scenarioTitle,
  hoveredIdx,
  onHoverIdx,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const stateRef = useRef({
    series,
    historyCount,
    mode,
    shockActive,
    breakActive,
    scenarioTitle,
    hoveredIdx,
  });
  stateRef.current = {
    series,
    historyCount,
    mode,
    shockActive,
    breakActive,
    scenarioTitle,
    hoveredIdx,
  };

  const simRef = useRef<{
    blend: number;
    particles: KineticParticle[];
  }>({
    blend: mode === 'KRAMA' ? 1 : 0,
    particles: Array.from({ length: 85 }, () => ({
      tNorm: Math.random(),
      yOffsetNorm: (Math.random() - 0.5) * 1.6,
      speed: 0.14 + Math.random() * 0.22,
      size: 1.4 + Math.random() * 1.5,
      alpha: 0.25 + Math.random() * 0.5,
    })),
  });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let lastDrawTs = 0;
    let isVisible = true;
    let width = 320;
    const height = CANVAS_HEIGHT;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(320, rect.width);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const targetW = Math.round(width * dpr);
      const targetH = Math.round(height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    const renderFrame = (now: number) => {
      rafId = 0;
      if (!isVisible || document.hidden) return;
      if (now - lastDrawTs < 16) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      lastDrawTs = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      ctx.clearRect(0, 0, width, height);

      const st = stateRef.current;
      const sim = simRef.current;
      const targetBlend = st.mode === 'KRAMA' ? 1 : 0;
      sim.blend += (targetBlend - sim.blend) * Math.min(1, dt * 8);

      const pad = PLOT_PAD;
      const plotW = width - pad.left - pad.right;
      const plotH = height - pad.top - pad.bottom;

      const pts = st.series;
      if (pts.length < 2) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      // Compute domain bounds
      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of pts) {
        const candidates = [p.kramaLower, p.kramaUpper, p.legacyHat];
        if (p.observed !== undefined) candidates.push(p.observed);
        for (const c of candidates) {
          if (c < minY) minY = c;
          if (c > maxY) maxY = c;
        }
      }
      const span = Math.max(8, maxY - minY);
      minY -= span * 0.1;
      maxY += span * 0.12;

      const toX = (idx: number) => pad.left + (idx / (pts.length - 1)) * plotW;
      const toY = (val: number) =>
        pad.top + plotH - ((val - minY) / (maxY - minY)) * plotH;

      // Subtle forecast horizon zone background
      const splitIdx = Math.min(pts.length - 1, Math.max(1, st.historyCount - 1));
      const splitX = toX(splitIdx);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(splitX, pad.top, pad.left + plotW - splitX, plotH);

      // Horizontal drafting grid lines
      ctx.lineWidth = 1;
      for (let g = 0; g <= 4; g += 1) {
        const yVal = minY + ((maxY - minY) * g) / 4;
        const yPx = toY(yVal);
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.06)';
        ctx.beginPath();
        ctx.moveTo(pad.left, yPx);
        ctx.lineTo(pad.left + plotW, yPx);
        ctx.stroke();

        ctx.fillStyle = '#888888';
        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(yVal.toFixed(0), pad.left - 8, yPx);
      }

      // Vertical horizon separator line
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.beginPath();
      ctx.moveTo(splitX, pad.top);
      ctx.lineTo(splitX, pad.top + plotH);
      ctx.stroke();
      ctx.restore();

      // Subtle bordered label for Conformal Horizon (inside plot, clear of edges)
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      const horizonText = 'CONFORMAL HORIZON ->';
      const horizonBadgeW = ctx.measureText(horizonText).width + 14;
      if (splitX + 10 + horizonBadgeW < pad.left + plotW - 6) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.1)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(splitX + 10, pad.top + 8, horizonBadgeW, 19, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(horizonText, splitX + 17, pad.top + 17.5);
      }

      // Conformal Prediction Cone Fill (interpolated visibility by blend)
      if (sim.blend > 0.05) {
        ctx.save();
        ctx.beginPath();
        for (let i = splitIdx; i < pts.length; i += 1) {
          const x = toX(i);
          const y = toY(pts[i].kramaUpper);
          if (i === splitIdx) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        for (let i = pts.length - 1; i >= splitIdx; i -= 1) {
          ctx.lineTo(toX(i), toY(pts[i].kramaLower));
        }
        ctx.closePath();
        ctx.fillStyle = `rgba(16, 185, 129, ${(0.11 * sim.blend).toFixed(3)})`;
        ctx.fill();

        // Conformal cone dashed bounds
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = `rgba(5, 150, 105, ${(0.35 * sim.blend).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = splitIdx; i < pts.length; i += 1) {
          const x = toX(i);
          const y = toY(pts[i].kramaUpper);
          if (i === splitIdx) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.beginPath();
        for (let i = splitIdx; i < pts.length; i += 1) {
          const x = toX(i);
          const y = toY(pts[i].kramaLower);
          if (i === splitIdx) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Kinetic particles streaming inside forecast cone
      for (const particle of sim.particles) {
        particle.tNorm += particle.speed * dt;
        if (particle.tNorm > 1) {
          particle.tNorm -= 1;
          particle.yOffsetNorm = (Math.random() - 0.5) * 1.5;
        }
        const fSpan = Math.max(1, pts.length - 1 - splitIdx);
        const exactIdx = splitIdx + particle.tNorm * fSpan;
        const idx0 = Math.min(pts.length - 1, Math.floor(exactIdx));
        const idx1 = Math.min(pts.length - 1, idx0 + 1);
        const frac = exactIdx - idx0;

        const p0 = pts[idx0];
        const p1 = pts[idx1];
        const kMid = p0.kramaHat * (1 - frac) + p1.kramaHat * frac;
        const lMid = p0.legacyHat * (1 - frac) + p1.legacyHat * frac;
        const halfBand =
          ((p0.kramaUpper - p0.kramaLower) * (1 - frac) +
            (p1.kramaUpper - p1.kramaLower) * frac) *
          0.38;

        const yTarget =
          lMid * (1 - sim.blend) +
          kMid * sim.blend +
          particle.yOffsetNorm * (sim.blend > 0.5 ? halfBand : halfBand * 1.5);

        const px = toX(exactIdx);
        const py = toY(yTarget);
        ctx.fillStyle =
          sim.blend >= 0.5
            ? `rgba(17, 17, 17, ${(particle.alpha * 0.45).toFixed(2)})`
            : `rgba(225, 29, 72, ${(particle.alpha * 0.45).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, particle.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Observed Historical Trace + Outlier Dots
      for (let i = 0; i < splitIdx; i += 1) {
        const p = pts[i];
        const pNext = pts[i + 1];
        if (p.observed !== undefined && pNext.observed !== undefined) {
          ctx.strokeStyle = 'rgba(100, 116, 139, 0.42)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(toX(i), toY(p.observed));
          ctx.lineTo(toX(i + 1), toY(pNext.observed));
          ctx.stroke();
        }
      }

      for (let i = 0; i <= splitIdx; i += 1) {
        const p = pts[i];
        if (p.observed === undefined) continue;
        const px = toX(i);
        const py = toY(p.observed);

        if (p.isSpike) {
          const pulseR = 4.2 + ((now * 0.004) % 1) * 7.5;
          const pulseAlpha = Math.max(0, 0.45 * (1 - ((now * 0.004) % 1)));
          ctx.strokeStyle = `rgba(225, 29, 72, ${pulseAlpha.toFixed(2)})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, pulseR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#E11D48';
          ctx.beginPath();
          ctx.arc(px, py, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else if (p.isBreak) {
          ctx.save();
          ctx.strokeStyle = '#D97706';
          ctx.setLineDash([2, 3]);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(px, pad.top);
          ctx.lineTo(px, pad.top + plotH);
          ctx.stroke();
          ctx.restore();

          ctx.font = '700 9px "JetBrains Mono", monospace';
          const breakLabel = 'PELT BREAK';
          const breakW = ctx.measureText(breakLabel).width + 16;
          ctx.fillStyle = '#FFF3B0';
          ctx.strokeStyle = '#D97706';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.roundRect(px - breakW / 2, pad.top + 8, breakW, 19, 4);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#92400E';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(breakLabel, px, pad.top + 17.5);
        } else if (i % 2 === 0) {
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.arc(px, py, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Legacy Baseline Trajectory (rose dashed reference)
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = sim.blend < 0.5 ? '#E11D48' : 'rgba(225, 29, 72, 0.42)';
      ctx.lineWidth = sim.blend < 0.5 ? 2.4 : 1.5;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 1) {
        const x = toX(i);
        const y = toY(pts[i].legacyHat);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // Krama Trajectory (historical solid + animated horizon flow + pulsing origin anchor)
      ctx.save();
      ctx.strokeStyle = sim.blend >= 0.5 ? '#111111' : 'rgba(17, 17, 17, 0.35)';
      ctx.lineWidth = sim.blend >= 0.5 ? 2.5 : 1.5;
      ctx.beginPath();
      for (let i = 0; i <= splitIdx; i += 1) {
        const val =
          pts[i].legacyHat * (1 - sim.blend) + pts[i].kramaHat * sim.blend;
        const x = toX(i);
        const y = toY(val);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.setLineDash([7, 4]);
      ctx.lineDashOffset = -(now * 0.025);
      ctx.beginPath();
      for (let i = splitIdx; i < pts.length; i += 1) {
        const val =
          pts[i].legacyHat * (1 - sim.blend) + pts[i].kramaHat * sim.blend;
        const x = toX(i);
        const y = toY(val);
        if (i === splitIdx) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // Pulsing Forecast Origin Node
      const originVal =
        pts[splitIdx].legacyHat * (1 - sim.blend) + pts[splitIdx].kramaHat * sim.blend;
      const ox = toX(splitIdx);
      const oy = toY(originVal);
      const originWave = (now * 0.0012) % 1;
      ctx.strokeStyle =
        sim.blend >= 0.5
          ? `rgba(5, 150, 105, ${(0.55 * (1 - originWave)).toFixed(2)})`
          : `rgba(225, 29, 72, ${(0.55 * (1 - originWave)).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ox, oy, 4.5 + originWave * 10, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = sim.blend >= 0.5 ? '#059669' : '#E11D48';
      ctx.beginPath();
      ctx.arc(ox, oy, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Crisp architectural border enclosing the plot area
      ctx.save();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(pad.left + 0.5, pad.top + 0.5, plotW - 1, plotH);
      ctx.restore();

      // X-axis sparse timestamps
      ctx.fillStyle = '#64748B';
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.textBaseline = 'top';
      for (const idx of [0, Math.floor(splitIdx / 2), splitIdx, pts.length - 1]) {
        const clamped = Math.min(pts.length - 1, Math.max(0, idx));
        ctx.textAlign =
          clamped === 0 ? 'left' : clamped === pts.length - 1 ? 'right' : 'center';
        ctx.fillText(pts[clamped].label, toX(clamped), pad.top + plotH + 10);
      }

      // Hover Crosshair
      if (st.hoveredIdx !== null && pts[st.hoveredIdx]) {
        const hIdx = st.hoveredIdx;
        const p = pts[hIdx];
        const hx = toX(hIdx);
        const hy = toY(sim.blend >= 0.5 ? p.kramaHat : p.legacyHat);

        ctx.save();
        ctx.strokeStyle = 'rgba(17, 17, 17, 0.3)';
        ctx.setLineDash([2, 2]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx, pad.top);
        ctx.lineTo(hx, pad.top + plotH);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = sim.blend >= 0.5 ? '#111111' : '#E11D48';
        ctx.beginPath();
        ctx.arc(hx, hy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      if (isVisible && !document.hidden) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const startLoop = () => {
      if (!rafId && isVisible && !document.hidden) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) startLoop();
        else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: '140px' }
    );
    io.observe(container);

    const onVisibility = () => {
      if (!document.hidden && isVisible) startLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    startLoop();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || series.length < 2) return;
    const plotW = Math.max(1, rect.width - PLOT_PAD.left - PLOT_PAD.right);
    const relX = (e.clientX - rect.left - PLOT_PAD.left) / plotW;
    if (relX < -0.02 || relX > 1.02) {
      onHoverIdx(null);
      return;
    }
    const idx = Math.min(
      series.length - 1,
      Math.max(0, Math.round(relX * (series.length - 1)))
    );
    onHoverIdx(idx);
  };

  const activePoint = hoveredIdx !== null ? series[hoveredIdx] : null;

  return (
    <div className="bg-white select-none">
      {/* Dedicated Telemetry & Legend Header (prevents badge clipping or tooltip overlap) */}
      <div className="px-4 sm:px-5 py-2.5 border-b border-slate-200/75 bg-white flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200/90 font-mono text-[10.5px] font-bold tracking-wide text-slate-900 whitespace-nowrap">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              mode === 'KRAMA' ? 'bg-emerald-600' : 'bg-rose-600'
            }`}
          />
          <span>
            {mode === 'KRAMA' ? 'KRAMA CONFORMAL' : 'LEGACY L2 BASELINE'} · {scenarioTitle}
          </span>
        </div>

        <div className="min-h-[28px] flex items-center">
          {activePoint ? (
            <div className="inline-flex flex-wrap items-center gap-3 px-3 py-1 rounded-md bg-slate-50 border border-slate-200 font-mono text-[11px] tabular-nums shadow-2xs">
              <span className="font-bold text-slate-900">{activePoint.label}</span>
              {activePoint.observed !== undefined && (
                <span className="text-slate-500">
                  obs <strong className="text-slate-900">{activePoint.observed.toFixed(2)}</strong>
                </span>
              )}
              <span className="text-emerald-700">
                krama <strong>{activePoint.kramaHat.toFixed(2)}</strong>
              </span>
              <span className="text-rose-600">
                legacy <strong>{activePoint.legacyHat.toFixed(2)}</strong>
              </span>
            </div>
          ) : (
            <div className="hidden sm:inline-flex items-center gap-3.5 px-2.5 py-1 rounded-md border border-slate-200/70 bg-slate-50/50 font-mono text-[10px] text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-slate-900 inline-block rounded-full" />
                Krama MAP
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500/20 border border-emerald-600/40 inline-block" />
                90% Conformal
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 border-t-2 border-dashed border-rose-500 inline-block" />
                Legacy L2
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Plot Canvas */}
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => onHoverIdx(null)}
        className="relative w-full h-[336px] bg-white cursor-crosshair"
      >
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>
    </div>
  );
};
