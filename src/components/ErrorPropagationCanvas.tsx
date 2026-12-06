import React, { useEffect, useRef } from 'react';
import { ErrorPropagationMetrics, Language } from '../types/metrology';
import { TRANSLATIONS } from '../data/translations';

interface ErrorPropagationCanvasProps {
  lang: Language;
  metrics: ErrorPropagationMetrics;
}

const LOGICAL_W = 860;
const LOGICAL_H = 540;

export const ErrorPropagationCanvas: React.FC<ErrorPropagationCanvasProps> = ({
  lang,
  metrics,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const animRef = useRef({
    d: metrics.measuredMm,
    dd: metrics.uncertaintyMm,
    pD: metrics.percentDiameter,
    pA: metrics.percentArea,
    pV: metrics.percentVolume,
  });

  const propsRef = useRef({ lang, metrics });
  propsRef.current = { lang, metrics };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth;
    let height = container.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    const resize = () => {
      if (!container || !canvas) return;
      width = Math.max(320, container.clientWidth);
      height = Math.max(320, container.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const drawRoundedRect = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      const radius = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + radius, y);
      c.arcTo(x + w, y, x + w, y + h, radius);
      c.arcTo(x + w, y + h, x, y + h, radius);
      c.arcTo(x, y + h, x, y, radius);
      c.arcTo(x, y, x + w, y, radius);
      c.closePath();
    };

    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const lerp = 1 - Math.exp(-12 * dt);

      const m = propsRef.current.metrics;
      const copy = TRANSLATIONS[propsRef.current.lang].errorCanvas;

      animRef.current.d += (m.measuredMm - animRef.current.d) * lerp;
      animRef.current.dd += (m.uncertaintyMm - animRef.current.dd) * lerp;
      animRef.current.pD += (m.percentDiameter - animRef.current.pD) * lerp;
      animRef.current.pA += (m.percentArea - animRef.current.pA) * lerp;
      animRef.current.pV += (m.percentVolume - animRef.current.pV) * lerp;

      const scale = Math.min(width / LOGICAL_W, height / LOGICAL_H);
      const offsetX = (width - LOGICAL_W * scale) / 2;
      const offsetY = (height - LOGICAL_H * scale) / 2;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Studio light-blue backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, '#f8fcff');
      bg.addColorStop(1, '#f0f9ff');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Subtle coordinate grid
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.lineWidth = 1;
      for (let gx = offsetX % 28; gx < width; gx += 28) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = offsetY % 28; gy < height; gy += 28) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      // ================================================================
      // ZONE 1 (TOP): Target Dimension d with Shaded Uncertainty Band ±Δd
      // ================================================================
      const z1X = 32;
      const z1Y = 22;
      const z1W = LOGICAL_W - 64;
      const z1H = 152;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      drawRoundedRect(ctx, z1X, z1Y, z1W, z1H, 16);
      ctx.fill();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 13.5px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(copy.title, z1X + 20, z1Y + 14);

      const dVal = animRef.current.d;
      const ddVal = animRef.current.dd;

      // Visual bar representation of d (mapped smoothly between 0.2mm and 10mm)
      const barCenterX = z1X + z1W / 2;
      const barCenterY = z1Y + 84;
      const maxBarW = 540;
      const pxPerMm = Math.min(82, maxBarW / Math.max(1.2, dVal + ddVal * 2.5));
      const coreW = Math.max(46, Math.min(440, dVal * pxPerMm));
      // Amplify tiny Δd visually just enough to always remain legible, while keeping proportional scaling
      const rawBandPx = ddVal * pxPerMm;
      const bandPx = Math.max(8, Math.min(88, rawBandPx * 2.2));

      const outerLeft = barCenterX - coreW / 2 - bandPx;
      const outerW = coreW + bandPx * 2;
      const coreLeft = barCenterX - coreW / 2;
      const barH = 38;

      // Shaded uncertainty tolerance envelope (±Δd)
      ctx.fillStyle = 'rgba(245, 158, 11, 0.24)';
      drawRoundedRect(ctx, outerLeft, barCenterY - barH / 2 - 6, outerW, barH + 12, 10);
      ctx.fill();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);

      // Solid measured core cylinder / rod cross-section (d)
      const rodGrad = ctx.createLinearGradient(0, barCenterY - barH / 2, 0, barCenterY + barH / 2);
      rodGrad.addColorStop(0, '#0284c7');
      rodGrad.addColorStop(0.35, '#38bdf8');
      rodGrad.addColorStop(0.7, '#0284c7');
      rodGrad.addColorStop(1, '#0369a1');
      ctx.fillStyle = rodGrad;
      drawRoundedRect(ctx, coreLeft, barCenterY - barH / 2, coreW, barH, 6);
      ctx.fill();
      ctx.strokeStyle = '#075985';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Core label inside bar
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 13px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`d = ${dVal.toFixed(2)} mm`, barCenterX, barCenterY);

      // Left & Right ±Δd edge markers
      ctx.fillStyle = '#b45309';
      ctx.font = '700 11.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`-${ddVal.toFixed(3)} mm`, outerLeft - 8, barCenterY);
      ctx.textAlign = 'left';
      ctx.fillText(`+${ddVal.toFixed(3)} mm`, outerLeft + outerW + 8, barCenterY);

      // Bottom bounds scale note
      const minBound = Math.max(0, dVal - ddVal);
      const maxBound = dVal + ddVal;
      ctx.fillStyle = '#475569';
      ctx.font = '600 11.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `[ ${minBound.toFixed(3)} mm  ≤  d_true  ≤  ${maxBound.toFixed(3)} mm ]   |   ${copy.uncertaintyBand}: ±${ddVal.toFixed(3)} mm`,
        barCenterX,
        z1Y + z1H - 18
      );

      // ================================================================
      // ZONE 2 (MIDDLE): 3 Dynamic Comparative Bars (1x, 2x, 3x Propagation)
      // ================================================================
      const z2X = 32;
      const z2Y = 190;
      const z2W = LOGICAL_W - 64;
      const z2H = 176;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      drawRoundedRect(ctx, z2X, z2Y, z2W, z2H, 16);
      ctx.fill();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 13.5px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(copy.errorAmplification, z2X + 20, z2Y + 14);

      const bars = [
        {
          label: copy.length1x,
          formula: 'εd = (Δd / d) × 100%',
          pct: animRef.current.pD,
          color: '#0284c7',
          bg: '#e0f2fe',
          textColor: '#0369a1',
        },
        {
          label: copy.area2x,
          formula: 'εA = 2 × (Δd / d) × 100%',
          pct: animRef.current.pA,
          color: '#059669',
          bg: '#d1fae5',
          textColor: '#047857',
        },
        {
          label: copy.volume3x,
          formula: 'εV = 3 × (Δd / d) × 100%',
          pct: animRef.current.pV,
          color: '#d97706',
          bg: '#fef3c7',
          textColor: '#b45309',
        },
      ];

      // Dynamic horizontal scale so bars always showcase exact 1:2:3 ratio clearly
      const maxPctScale = Math.max(12, animRef.current.pV * 1.15);
      const trackLeft = z2X + 225;
      const trackW = z2W - 335;

      bars.forEach((b, idx) => {
        const rowY = z2Y + 46 + idx * 42;

        // Left title & formula
        ctx.fillStyle = '#0f172a';
        ctx.font = '700 12px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(b.label, z2X + 20, rowY);

        ctx.fillStyle = '#64748b';
        ctx.font = '500 10.5px "IBM Plex Mono", monospace';
        ctx.fillText(b.formula, z2X + 20, rowY + 16);

        // Background track
        ctx.fillStyle = b.bg;
        drawRoundedRect(ctx, trackLeft, rowY + 4, trackW, 22, 11);
        ctx.fill();

        // Active fill bar (proportional 1 : 2 : 3!)
        const fillW = Math.max(10, Math.min(trackW, (b.pct / maxPctScale) * trackW));
        ctx.fillStyle = b.color;
        drawRoundedRect(ctx, trackLeft, rowY + 4, fillW, 22, 11);
        ctx.fill();

        // Right percentage readout
        ctx.fillStyle = b.textColor;
        ctx.font = '700 14px "IBM Plex Mono", monospace';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${b.pct.toFixed(2)}%`, z2X + z2W - 20, rowY + 15);
      });

      // ================================================================
      // ZONE 3 (BOTTOM): Same Instrument Δd — Thin Wire (0.5mm) vs Thick Rod (5.0mm)
      // ================================================================
      const z3X = 32;
      const z3Y = 382;
      const z3W = LOGICAL_W - 64;
      const z3H = 138;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      drawRoundedRect(ctx, z3X, z3Y, z3W, z3H, 16);
      ctx.fill();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 13px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(copy.comparisonTitle, z3X + 20, z3Y + 14);

      const errWire = (ddVal / 0.5) * 100;
      const errCurrent = (ddVal / dVal) * 100;
      const errRod = (ddVal / 5.0) * 100;
      const maxComp = Math.max(errWire, errCurrent, errRod, 2.5);

      const compItems = [
        {
          title: copy.thinWire,
          val: errWire,
          color: '#e11d48',
          track: '#ffe4e6',
          tag: '10×',
        },
        {
          title: `${copy.currentObj} (${dVal.toFixed(2)} mm)`,
          val: errCurrent,
          color: '#059669',
          track: '#d1fae5',
          tag: `${(5.0 / dVal).toFixed(1)}×`,
        },
        {
          title: copy.thickRod,
          val: errRod,
          color: '#0284c7',
          track: '#e0f2fe',
          tag: '1×',
        },
      ];

      const colW = (z3W - 60) / 3;
      compItems.forEach((item, i) => {
        const cx = z3X + 20 + i * (colW + 10);
        const cy = z3Y + 42;

        ctx.fillStyle = '#f8fafc';
        drawRoundedRect(ctx, cx, cy, colW, 80, 10);
        ctx.fill();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#334155';
        ctx.font = '600 11.5px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(item.title, cx + 12, cy + 10);

        ctx.fillStyle = item.color;
        ctx.font = '700 18px "IBM Plex Mono", monospace';
        ctx.fillText(`${item.val.toFixed(2)}%`, cx + 12, cy + 30);

        // Ratio factor
        ctx.fillStyle = '#64748b';
        ctx.font = '700 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(item.tag, cx + colW - 12, cy + 36);

        // Mini proportional bar
        const bw = colW - 24;
        ctx.fillStyle = item.track;
        drawRoundedRect(ctx, cx + 12, cy + 60, bw, 8, 4);
        ctx.fill();

        const fw = Math.max(6, Math.min(bw, (item.val / maxComp) * bw));
        ctx.fillStyle = item.color;
        drawRoundedRect(ctx, cx + 12, cy + 60, fw, 8, 4);
        ctx.fill();
      });

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="relative flex flex-col w-full h-full bg-white/95 border border-sky-200 rounded-2xl shadow-sm overflow-hidden">
      <div
        ref={containerRef}
        className="relative flex-1 min-h-[460px] lg:min-h-0 w-full select-none"
      >
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>
    </div>
  );
};
