import React, { useEffect, useRef } from 'react';

interface GridBeam {
  axis: 'H' | 'V';
  track: number;
  pos: number;
  speed: number;
  dir: 1 | -1;
  length: number;
  tint: 'indigo' | 'emerald';
}

interface DepthCube {
  col: number;
  row: number;
  bornAt: number;
  durationMs: number;
  kind: 'up' | 'down';
  tint: 'indigo' | 'emerald' | 'slate';
  ix?: number;
  iy?: number;
}

const CELL = 56;

interface AnimatedGridCubesProps {
  theme?: 'light' | 'dark';
}

export const AnimatedGridCubes: React.FC<AnimatedGridCubesProps> = ({ theme = 'light' }) => {
  const isDark = theme === 'dark';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let rafId = 0;
    let isVisible = true;
    const beams: GridBeam[] = [];
    const cubes: DepthCube[] = [];
    let lastTs = performance.now();
    let lastDrawTs = 0;
    let lastSpawnAt = 0;
    let nextKindToggle = 0;
    const gridCache = document.createElement('canvas');

    const initBeams = (w: number, h: number) => {
      beams.length = 0;
      const cols = Math.max(8, Math.floor(w / CELL));
      const rows = Math.max(3, Math.min(13, Math.floor(h / CELL)));

      const hRows = (isDark ? [1, 2, 3, 4] : [1, 3, 5, 7]).filter((r) => r < rows);
      for (let i = 0; i < hRows.length; i += 1) {
        const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
        beams.push({
          axis: 'H',
          track: hRows[i],
          pos: dir === 1 ? -140 - i * 210 : w + 140 + i * 190,
          speed: 125 + i * 14,
          dir,
          length: 110,
          tint: i % 2 === 0 ? 'indigo' : 'emerald',
        });
      }

      const vCols = [
        Math.max(1, Math.floor(cols * 0.14)),
        Math.max(2, Math.floor(cols * 0.28)),
        Math.min(cols - 2, Math.floor(cols * 0.64)),
        Math.min(cols - 1, Math.floor(cols * 0.84)),
      ];
      for (let i = 0; i < vCols.length; i += 1) {
        const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
        beams.push({
          axis: 'V',
          track: vCols[i],
          pos: dir === 1 ? -120 - i * 170 : Math.min(h, rows * CELL) + 120 + i * 160,
          speed: 110 + i * 12,
          dir,
          length: 100,
          tint: i % 2 === 0 ? 'emerald' : 'indigo',
        });
      }
    };

    const isIsolated = (col: number, row: number) =>
      !cubes.some((c) => Math.abs(c.col - col) <= 1 && Math.abs(c.row - row) <= 1);

    const spawnRandomCube = (now: number) => {
      const cap = isDark ? 15 : 13;
      if (cubes.length >= cap || width < 100) return;

      const cols = Math.max(6, Math.floor(width / CELL));
      const maxRows = isDark
        ? Math.max(3, Math.floor(height / CELL))
        : Math.max(7, Math.min(15, Math.floor(height / CELL)));
      const centerStart = Math.floor(cols * 0.2);
      const centerEnd = Math.ceil(cols * 0.8);
      const rightStart = Math.floor(cols * 0.44);

      for (let attempt = 0; attempt < 24; attempt += 1) {
        // In compact dark banner mode, weight cubes prominently into the open right-side visual stage
        let col =
          isDark && Math.random() < 0.72 && cols > rightStart + 1
            ? rightStart + Math.floor(Math.random() * (cols - rightStart))
            : Math.floor(Math.random() * cols);
        let row = Math.floor(Math.random() * maxRows);

        if (!isDark && row >= 7 && col >= centerStart && col <= centerEnd && cols > 8) {
          if (Math.random() < 0.55) {
            row = Math.floor(Math.random() * 7);
          } else {
            col =
              Math.random() < 0.5
                ? Math.floor(Math.random() * Math.max(1, centerStart))
                : centerEnd + Math.floor(Math.random() * Math.max(1, cols - centerEnd));
            col = Math.max(0, Math.min(cols - 1, col));
          }
        }

        if (isIsolated(col, row)) {
          const tints: DepthCube['tint'][] = isDark
            ? ['indigo', 'emerald', 'indigo', 'slate']
            : ['indigo', 'slate', 'emerald'];
          // Strictly alternate pop-up and pop-down so both motions stay balanced
          const kind: DepthCube['kind'] = nextKindToggle % 2 === 0 ? 'up' : 'down';
          nextKindToggle += 1;
          cubes.push({
            col,
            row,
            bornAt: now,
            durationMs: (isDark ? 2400 : 3200) + Math.random() * 1200,
            kind,
            tint: tints[Math.floor(Math.random() * tints.length)],
          });
          return;
        }
      }
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(320, rect.width);
      height = isDark ? Math.max(200, rect.height) : Math.max(360, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Pre-render static 56px architectural grid lines once per resize
      gridCache.width = canvas.width;
      gridCache.height = canvas.height;
      const gctx = gridCache.getContext('2d');
      if (gctx) {
        gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        gctx.clearRect(0, 0, width, height);
        gctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.13)' : 'rgba(15, 23, 42, 0.05)';
        gctx.lineWidth = 1;
        gctx.beginPath();
        for (let x = 0; x <= width; x += CELL) {
          gctx.moveTo(x + 0.5, 0);
          gctx.lineTo(x + 0.5, height);
        }
        for (let y = 0; y <= height; y += CELL) {
          gctx.moveTo(0, y + 0.5);
          gctx.lineTo(width, y + 0.5);
        }
        gctx.stroke();
      }

      initBeams(width, height);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    // Seed immediate balanced pop-ups & pop-downs across Hero
    const startNow = performance.now();
    for (let i = 0; i < 10; i += 1) {
      spawnRandomCube(startNow - i * 310);
    }

    const drawQuad = (
      p0: [number, number],
      p1: [number, number],
      p2: [number, number],
      p3: [number, number],
      fill: string | CanvasGradient,
      stroke?: string
    ) => {
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.lineTo(p3[0], p3[1]);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }
    };

    const render = (now: number) => {
      rafId = 0;
      if (!isVisible || document.hidden) return;
      if (now - lastDrawTs < 18) {
        rafId = requestAnimationFrame(render);
        return;
      }
      lastDrawTs = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      ctx.clearRect(0, 0, width, height);

      const cols = Math.max(6, Math.floor(width / CELL));
      const maxH = Math.min(height, 14 * CELL);
      const centerStart = Math.floor(cols * 0.22);
      const centerEnd = Math.ceil(cols * 0.78);

      // Update grid-line telemetry beams
      for (const b of beams) {
        b.pos += b.speed * b.dir * dt;
        const limit = b.axis === 'H' ? width : maxH;
        if (b.dir === 1 && b.pos - b.length > limit + 120) {
          b.pos = -120;
        } else if (b.dir === -1 && b.pos + b.length < -120) {
          b.pos = limit + 120;
        }
      }

      // Beam crossings can trigger an isolated cube too
      if (cubes.length < 13) {
        for (const hBeam of beams) {
          if (hBeam.axis !== 'H') continue;
          for (const vBeam of beams) {
            if (vBeam.axis !== 'V') continue;
            const ix = vBeam.track * CELL;
            const iy = hBeam.track * CELL;
            if (Math.abs(hBeam.pos - ix) < 22 && Math.abs(vBeam.pos - iy) < 22) {
              const col = Math.max(0, Math.min(cols - 1, vBeam.track - (vBeam.dir > 0 ? 0 : 1)));
              const row = Math.max(0, hBeam.track - (hBeam.dir > 0 ? 0 : 1));
              const hiddenBehindCard = row >= 7 && col >= centerStart && col <= centerEnd;
              if (!hiddenBehindCard && isIsolated(col, row)) {
                const kind: DepthCube['kind'] = nextKindToggle % 2 === 0 ? 'up' : 'down';
                nextKindToggle += 1;
                cubes.push({
                  col,
                  row,
                  ix,
                  iy,
                  bornAt: now,
                  durationMs: 3200 + Math.random() * 1200,
                  kind,
                  tint: hBeam.tint,
                });
              }
            }
          }
        }
      }

      // Steady autonomous spawn fills out remaining balanced budget
      if (now - lastSpawnAt > 360) {
        spawnRandomCube(now);
        lastSpawnAt = now;
      }

      for (let i = cubes.length - 1; i >= 0; i -= 1) {
        if (now - cubes[i].bornAt >= cubes[i].durationMs) {
          cubes.splice(i, 1);
        }
      }

      // 1. Crisp cached 56px hairline architectural grid
      ctx.drawImage(gridCache, 0, 0, width, height);

      // 2. Whisper-subtle gliding telemetry beams along grid lines
      for (const b of beams) {
        const rgb = b.tint === 'indigo' ? '99, 102, 241' : '16, 185, 129';
        if (b.axis === 'H') {
          const y = b.track * CELL + 0.5;
          const tail = b.pos - b.dir * b.length;
          const grad = ctx.createLinearGradient(tail, y, b.pos, y);
          grad.addColorStop(0, `rgba(${rgb}, 0)`);
          grad.addColorStop(0.75, `rgba(${rgb}, 0.24)`);
          grad.addColorStop(1, `rgba(${rgb}, 0.65)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(tail, y);
          ctx.lineTo(b.pos, y);
          ctx.stroke();
        } else {
          const x = b.track * CELL + 0.5;
          const tail = b.pos - b.dir * b.length;
          const grad = ctx.createLinearGradient(x, tail, x, b.pos);
          grad.addColorStop(0, `rgba(${rgb}, 0)`);
          grad.addColorStop(0.75, `rgba(${rgb}, 0.24)`);
          grad.addColorStop(1, `rgba(${rgb}, 0.65)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(x, tail);
          ctx.lineTo(x, b.pos);
          ctx.stroke();
        }
      }

      // 3. Render smooth C2 pop-down & pop-up 3D cubes
      const cStart = Math.floor(cols * 0.24);
      const cEnd = Math.ceil(cols * 0.76);
      const ordered = [...cubes].sort(
        (a, b) => (a.kind === 'up' ? 1 : -1) - (b.kind === 'up' ? 1 : -1)
      );

      for (const cube of ordered) {
        const p = Math.min(1, Math.max(0, (now - cube.bornAt) / cube.durationMs));
        const e = 0.5 * (1 - Math.cos(2 * Math.PI * p));
        if (e <= 0.015) continue;

        const x0 = cube.col * CELL;
        const y0 = cube.row * CELL;
        const x1 = x0 + CELL;
        const y1 = y0 + CELL;

        const behindText = isDark
          ? cube.col <= Math.floor(cols * 0.44)
          : cube.row >= 1 && cube.row <= 5 && cube.col >= cStart && cube.col <= cEnd;
        const alpha = (behindText ? (isDark ? 0.34 : 0.48) : 0.94) * e;

        // Subtle intersection spark if beam-triggered
        if (cube.ix !== undefined && cube.iy !== undefined && p < 0.32) {
          const fw = p / 0.32;
          const rgb = isDark
            ? cube.tint === 'indigo'
              ? '129, 140, 248'
              : '52, 211, 153'
            : cube.tint === 'indigo'
              ? '99, 102, 241'
              : '16, 185, 129';
          ctx.strokeStyle = `rgba(${rgb}, ${((isDark ? 0.65 : 0.48) * (1 - fw)).toFixed(3)})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(cube.ix + 0.5, cube.iy + 0.5, 2 + fw * 11, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (cube.kind === 'up') {
          // ── POP-UP 3D EXTRUDED CUBE ──
          const liftY = e * 10.5;
          const liftX = e * 7;
          const fx0 = x0 - liftX;
          const fy0 = y0 - liftY;
          const fx1 = x1 - liftX;
          const fy1 = y1 - liftY;

          // Soft GPU-friendly drop shadow without expensive software shadowBlur
          ctx.fillStyle = isDark
            ? `rgba(0, 0, 0, ${(0.55 * alpha).toFixed(3)})`
            : `rgba(15, 23, 42, ${(0.045 * alpha).toFixed(3)})`;
          ctx.fillRect(x0 + 4 * e, y0 + 7 * e, CELL - 2, CELL - 2);
          ctx.fillStyle = isDark
            ? `rgba(0, 0, 0, ${(0.35 * alpha).toFixed(3)})`
            : `rgba(15, 23, 42, ${(0.035 * alpha).toFixed(3)})`;
          ctx.fillRect(x0 + 2 * e, y0 + 4 * e, CELL - 2, CELL - 2);

          const rightColor = isDark
            ? cube.tint === 'indigo'
              ? `rgba(79, 70, 229, ${(0.42 * alpha).toFixed(3)})`
              : cube.tint === 'emerald'
                ? `rgba(16, 185, 129, ${(0.36 * alpha).toFixed(3)})`
                : `rgba(51, 65, 85, ${(0.52 * alpha).toFixed(3)})`
            : cube.tint === 'indigo'
              ? `rgba(199, 210, 254, ${(0.84 * alpha).toFixed(3)})`
              : cube.tint === 'emerald'
                ? `rgba(167, 243, 208, ${(0.8 * alpha).toFixed(3)})`
                : `rgba(226, 232, 240, ${(0.86 * alpha).toFixed(3)})`;

          const bottomColor = isDark
            ? cube.tint === 'indigo'
              ? `rgba(55, 48, 163, ${(0.54 * alpha).toFixed(3)})`
              : cube.tint === 'emerald'
                ? `rgba(5, 150, 105, ${(0.46 * alpha).toFixed(3)})`
                : `rgba(30, 41, 59, ${(0.64 * alpha).toFixed(3)})`
            : cube.tint === 'indigo'
              ? `rgba(165, 180, 252, ${(0.88 * alpha).toFixed(3)})`
              : cube.tint === 'emerald'
                ? `rgba(110, 231, 183, ${(0.82 * alpha).toFixed(3)})`
                : `rgba(203, 213, 225, ${(0.82 * alpha).toFixed(3)})`;

          const topGrad = ctx.createLinearGradient(fx0, fy0, fx1, fy1);
          if (isDark) {
            topGrad.addColorStop(0, `rgba(22, 26, 38, ${(0.96 * alpha).toFixed(3)})`);
            topGrad.addColorStop(
              1,
              cube.tint === 'indigo'
                ? `rgba(49, 46, 129, ${(0.72 * alpha).toFixed(3)})`
                : cube.tint === 'emerald'
                  ? `rgba(6, 78, 59, ${(0.66 * alpha).toFixed(3)})`
                  : `rgba(30, 41, 59, ${(0.86 * alpha).toFixed(3)})`
            );
          } else {
            topGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.98 * alpha).toFixed(3)})`);
            topGrad.addColorStop(
              1,
              cube.tint === 'indigo'
                ? `rgba(238, 242, 255, ${(0.95 * alpha).toFixed(3)})`
                : cube.tint === 'emerald'
                  ? `rgba(236, 253, 245, ${(0.94 * alpha).toFixed(3)})`
                  : `rgba(248, 250, 252, ${(0.96 * alpha).toFixed(3)})`
            );
          }

          const stroke = isDark
            ? cube.tint === 'indigo'
              ? `rgba(129, 140, 248, ${(0.58 * alpha).toFixed(3)})`
              : cube.tint === 'emerald'
                ? `rgba(52, 211, 153, ${(0.54 * alpha).toFixed(3)})`
                : `rgba(148, 163, 184, ${(0.34 * alpha).toFixed(3)})`
            : cube.tint === 'indigo'
              ? `rgba(99, 102, 241, ${(0.36 * alpha).toFixed(3)})`
              : cube.tint === 'emerald'
                ? `rgba(16, 185, 129, ${(0.34 * alpha).toFixed(3)})`
                : `rgba(148, 163, 184, ${(0.42 * alpha).toFixed(3)})`;

          drawQuad([fx1, fy0], [x1, y0], [x1, y1], [fx1, fy1], rightColor, stroke);
          drawQuad([fx0, fy1], [fx1, fy1], [x1, y1], [x0, y1], bottomColor, stroke);
          drawQuad([fx0, fy0], [fx1, fy0], [fx1, fy1], [fx0, fy1], topGrad, stroke);
        } else {
          // ── POP-DOWN 3D RECESSED CAVITY ──
          const sinkY = e * 7.5;
          const sinkX = e * 5.5;
          const ix0 = x0 + sinkX;
          const iy0 = y0 + sinkY;

          const floorGrad = ctx.createLinearGradient(ix0, iy0, x1, y1);
          if (isDark) {
            floorGrad.addColorStop(0, `rgba(2, 4, 8, ${(0.92 * alpha).toFixed(3)})`);
            floorGrad.addColorStop(
              1,
              cube.tint === 'indigo'
                ? `rgba(30, 27, 75, ${(0.76 * alpha).toFixed(3)})`
                : cube.tint === 'emerald'
                  ? `rgba(6, 78, 59, ${(0.62 * alpha).toFixed(3)})`
                  : `rgba(15, 23, 42, ${(0.84 * alpha).toFixed(3)})`
            );
          } else {
            floorGrad.addColorStop(0, `rgba(226, 232, 240, ${(0.76 * alpha).toFixed(3)})`);
            floorGrad.addColorStop(
              1,
              cube.tint === 'indigo'
                ? `rgba(238, 242, 255, ${(0.84 * alpha).toFixed(3)})`
                : cube.tint === 'emerald'
                  ? `rgba(236, 253, 245, ${(0.82 * alpha).toFixed(3)})`
                  : `rgba(248, 250, 252, ${(0.84 * alpha).toFixed(3)})`
            );
          }

          drawQuad([ix0, iy0], [x1, iy0], [x1, y1], [ix0, y1], floorGrad);
          drawQuad(
            [x0, y0],
            [x1, y0],
            [x1, iy0],
            [ix0, iy0],
            isDark
              ? `rgba(0, 0, 0, ${(0.72 * alpha).toFixed(3)})`
              : `rgba(148, 163, 184, ${(0.42 * alpha).toFixed(3)})`
          );
          drawQuad(
            [x0, y0],
            [ix0, iy0],
            [ix0, y1],
            [x0, y1],
            isDark
              ? `rgba(30, 41, 59, ${(0.54 * alpha).toFixed(3)})`
              : `rgba(203, 213, 225, ${(0.48 * alpha).toFixed(3)})`
          );
          ctx.strokeStyle = isDark
            ? `rgba(129, 140, 248, ${(0.28 * alpha).toFixed(3)})`
            : `rgba(148, 163, 184, ${(0.4 * alpha).toFixed(3)})`;
          ctx.lineWidth = 0.85;
          ctx.strokeRect(x0 + 0.5, y0 + 0.5, CELL - 1, CELL - 1);
        }
      }

      if (isVisible && !document.hidden) {
        rafId = requestAnimationFrame(render);
      }
    };

    const startLoop = () => {
      if (!rafId && isVisible && !document.hidden) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(render);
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
      { rootMargin: '120px' }
    );
    io.observe(container);

    const onVisibility = () => {
      if (!document.hidden && isVisible) startLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    // Interactive cursor hover ripple spawns a cube under cursor in dark showcase banner
    const parentEl = container.parentElement;
    let lastHoverAt = 0;
    const onPointerMove = (e: MouseEvent) => {
      if (!isDark || !isVisible) return;
      const now = performance.now();
      if (now - lastHoverAt < 260) return;
      const rect = container.getBoundingClientRect();
      const col = Math.floor((e.clientX - rect.left) / CELL);
      const row = Math.floor((e.clientY - rect.top) / CELL);
      if (col >= 0 && row >= 0 && isIsolated(col, row)) {
        lastHoverAt = now;
        const kind: DepthCube['kind'] = nextKindToggle % 2 === 0 ? 'up' : 'down';
        nextKindToggle += 1;
        cubes.push({
          col,
          row,
          bornAt: now,
          durationMs: 2600,
          kind,
          tint: kind === 'up' ? 'emerald' : 'indigo',
        });
      }
    };
    if (isDark && parentEl) {
      parentEl.addEventListener('mousemove', onPointerMove);
    }

    startLoop();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      if (isDark && parentEl) {
        parentEl.removeEventListener('mousemove', onPointerMove);
      }
    };
  }, [isDark]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`absolute inset-0 z-0 pointer-events-none overflow-hidden ${isDark ? 'bg-[#05070B]' : ''}`}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 90% 85% at 72% 50%, transparent 55%, rgba(5,7,11,0.85) 100%), linear-gradient(90deg, rgba(5,7,11,0.72) 0%, rgba(5,7,11,0.28) 44%, rgba(5,7,11,0.02) 76%)'
            : 'radial-gradient(ellipse 96% 84% at 50% 24%, transparent 62%, #FFFFFF 100%)',
        }}
      />
    </div>
  );
};
