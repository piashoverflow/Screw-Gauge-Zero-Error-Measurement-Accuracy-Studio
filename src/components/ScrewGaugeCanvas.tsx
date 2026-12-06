import React, { useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Eye,
  EyeOff,
  Hand,
  Maximize2,
  MoveVertical,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AnatomyPartId,
  DivisionsOption,
  LabModule,
  Language,
  MetrologyReading,
  PitchOption,
  SpecimenId,
} from '../types/metrology';
import { SPECIMENS, TRANSLATIONS } from '../data/translations';
import { formatMm, getDecimalsForLC, playRatchetClickSound } from '../utils/metrologyMath';

interface ScrewGaugeCanvasProps {
  lang: Language;
  activeModule: LabModule;
  pitch: PitchOption;
  divisions: DivisionsOption;
  targetGapMm: number;
  zeroErrorSteps: number;
  reading: MetrologyReading;
  showAnatomyLabels: boolean;
  selectedAnatomy: AnatomyPartId;
  onSelectAnatomy: (part: AnatomyPartId) => void;
  specimenActive: boolean;
  specimenId: SpecimenId;
  specimenDiameterMm: number;
  hideReadingSpoilers: boolean;
  ratchetTriggerCount: number;
  pitchFlashTrigger: number;
  onUserChangeGap: (newGapMm: number) => void;
  onRatchetClamped?: () => void;
}

interface PinHitbox {
  id: AnatomyPartId;
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  num: number;
}

// Tightly framed logical coordinate space so the micrometer fills the full viewport boldly
const LOGICAL_W = 810;
const LOGICAL_H = 468;
const AXIS_Y = 176;
const ANVIL_RIGHT_X = 166;
const GAP_PX_PER_MM = 11.2;
const SLEEVE_LEFT_X = 374;
const SLEEVE_ZERO_X = 392;
const SLEEVE_RIGHT_X = 544;
const SLEEVE_PX_PER_MM = 10.6;
const MAX_GAP_MM = 12.0;

const MIN_ZOOM = 1.0;
const MAX_ZOOM = 5.0;

export const ScrewGaugeCanvas: React.FC<ScrewGaugeCanvasProps> = ({
  lang,
  activeModule,
  pitch,
  divisions,
  targetGapMm,
  zeroErrorSteps,
  reading,
  showAnatomyLabels,
  selectedAnatomy,
  onSelectAnatomy,
  specimenActive,
  specimenId,
  specimenDiameterMm,
  hideReadingSpoilers,
  ratchetTriggerCount,
  pitchFlashTrigger,
  onUserChangeGap,
  onRatchetClamped,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showLoupe, setShowLoupe] = useState(true);
  const [interactionTool, setInteractionTool] = useState<'smart' | 'pan'>('smart');
  const [zoomDisplay, setZoomDisplay] = useState(100);
  const [cursorMode, setCursorMode] = useState<
    'default' | 'grab' | 'grabbing' | 'pointer' | 'ns-resize' | 'move'
  >('default');

  // Camera zoom & pan state (target + smoothly animated current values in logical space)
  const cameraTargetRef = useRef({ zoom: 1.0, panX: 0, panY: 0 });
  const cameraAnimRef = useRef({ zoom: 1.0, panX: 0, panY: 0 });
  const viewportSizeRef = useRef({ width: 810, height: 468, baseScale: 1 });

  // Active touch pointers for pinch-to-zoom
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{
    dist: number;
    zoom: number;
    midLogicalX: number;
    midLogicalY: number;
  } | null>(null);

  // Smooth animated mechanical state
  const animGapRef = useRef(targetGapMm);
  const animZeroErrRef = useRef(zeroErrorSteps);
  const ratchetPulseRef = useRef(0);
  const pitchFlashRef = useRef(0);
  const hoveredPartRef = useRef<AnatomyPartId | null>(null);
  const pinHitboxesRef = useRef<PinHitbox[]>([]);

  const dragStateRef = useRef<{
    mode: 'none' | 'thimble' | 'pan';
    startClientX: number;
    startClientY: number;
    startLogicalY: number;
    startGap: number;
    startPanX: number;
    startPanY: number;
    clampedNotified: boolean;
  }>({
    mode: 'none',
    startClientX: 0,
    startClientY: 0,
    startLogicalY: 0,
    startGap: 0,
    startPanX: 0,
    startPanY: 0,
    clampedNotified: false,
  });

  const propsRef = useRef({
    lang,
    activeModule,
    pitch,
    divisions,
    targetGapMm,
    zeroErrorSteps,
    reading,
    showAnatomyLabels,
    selectedAnatomy,
    specimenActive,
    specimenId,
    specimenDiameterMm,
    hideReadingSpoilers,
    showLoupe,
    interactionTool,
  });

  propsRef.current = {
    lang,
    activeModule,
    pitch,
    divisions,
    targetGapMm,
    zeroErrorSteps,
    reading,
    showAnatomyLabels,
    selectedAnatomy,
    specimenActive,
    specimenId,
    specimenDiameterMm,
    hideReadingSpoilers,
    showLoupe,
    interactionTool,
  };

  useEffect(() => {
    if (ratchetTriggerCount > 0) {
      ratchetPulseRef.current = 1.0;
    }
  }, [ratchetTriggerCount]);

  useEffect(() => {
    if (pitchFlashTrigger > 0) {
      pitchFlashRef.current = 1.0;
    }
  }, [pitchFlashTrigger]);

  // Clamp pan so the user can inspect any corner cleanly without losing the gauge off-screen
  const clampPan = (panX: number, panY: number, zoom: number) => {
    if (zoom <= 1.01) return { panX: 0, panY: 0 };
    const maxPanX = (LOGICAL_W * 0.48) * (1 - 1 / zoom) + 80;
    const maxPanY = (LOGICAL_H * 0.48) * (1 - 1 / zoom) + 60;
    return {
      panX: Math.max(-maxPanX, Math.min(maxPanX, panX)),
      panY: Math.max(-maxPanY, Math.min(maxPanY, panY)),
    };
  };

  const getEffScale = (zoomVal: number) => viewportSizeRef.current.baseScale * zoomVal;

  // Convert client pointer position to logical coordinates using current camera
  const toLogical = (clientX: number, clientY: number, useTarget = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: LOGICAL_W / 2, y: LOGICAL_H / 2 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const cam = useTarget ? cameraTargetRef.current : cameraAnimRef.current;
    const eff = getEffScale(cam.zoom);
    return {
      x: (sx - rect.width / 2) / eff - cam.panX + LOGICAL_W / 2,
      y: (sy - rect.height / 2) / eff - cam.panY + LOGICAL_H / 2,
    };
  };

  // Zoom smoothly toward a specific screen point (clientX, clientY) or canvas center
  const zoomTowardScreenPoint = (nextZoomRaw: number, clientX?: number, clientY?: number) => {
    const canvas = canvasRef.current;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(nextZoomRaw.toFixed(3))));
    const prevTarget = cameraTargetRef.current;

    if (!canvas || clientX === undefined || clientY === undefined) {
      const clamped = clampPan(prevTarget.panX, prevTarget.panY, nextZoom);
      cameraTargetRef.current = { zoom: nextZoom, ...clamped };
      setZoomDisplay(Math.round(nextZoom * 100));
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const prevEff = getEffScale(prevTarget.zoom);
    const nextEff = getEffScale(nextZoom);

    // Logical point currently under cursor
    const lx = (sx - rect.width / 2) / prevEff - prevTarget.panX + LOGICAL_W / 2;
    const ly = (sy - rect.height / 2) / prevEff - prevTarget.panY + LOGICAL_H / 2;

    // Solve pan so (lx, ly) stays at (sx, sy) under nextEff
    const newPanX = (sx - rect.width / 2) / nextEff - (lx - LOGICAL_W / 2);
    const newPanY = (sy - rect.height / 2) / nextEff - (ly - LOGICAL_H / 2);
    const clamped = clampPan(newPanX, newPanY, nextZoom);

    cameraTargetRef.current = { zoom: nextZoom, ...clamped };
    setZoomDisplay(Math.round(nextZoom * 100));
  };

  // Smoothly focus camera onto any logical coordinate (lx, ly) at given zoom
  const focusOnLogicalPoint = (lx: number, ly: number, targetZoom: number) => {
    const z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, targetZoom));
    const desiredPanX = LOGICAL_W / 2 - lx;
    const desiredPanY = LOGICAL_H / 2 - ly;
    const clamped = clampPan(desiredPanX, desiredPanY, z);
    cameraTargetRef.current = { zoom: z, ...clamped };
    setZoomDisplay(Math.round(z * 100));
  };

  const handleResetView = () => {
    cameraTargetRef.current = { zoom: 1.0, panX: 0, panY: 0 };
    setZoomDisplay(100);
  };

  const handleFocusJaw = () => {
    const gapMidX = ANVIL_RIGHT_X + (animGapRef.current * GAP_PX_PER_MM) / 2;
    focusOnLogicalPoint(gapMidX, AXIS_Y, 2.75);
  };

  const handleFocusScale = () => {
    const lc = propsRef.current.pitch / propsRef.current.divisions;
    const scaleMm = animGapRef.current + animZeroErrRef.current * lc;
    const bevelX = SLEEVE_ZERO_X + scaleMm * SLEEVE_PX_PER_MM;
    focusOnLogicalPoint(bevelX + 6, AXIS_Y, 3.4);
  };

  const isOverThimbleArea = (lx: number, ly: number) => {
    const lc = propsRef.current.pitch / propsRef.current.divisions;
    const scaleMm = animGapRef.current + animZeroErrRef.current * lc;
    const bevelX = SLEEVE_ZERO_X + scaleMm * SLEEVE_PX_PER_MM;
    return lx >= bevelX - 8 && lx <= bevelX + 240 && ly >= AXIS_Y - 48 && ly <= AXIS_Y + 48;
  };

  const hitTestPin = (lx: number, ly: number): AnatomyPartId | null => {
    if (propsRef.current.activeModule !== 1 || !propsRef.current.showAnatomyLabels) {
      return null;
    }
    for (const pin of pinHitboxesRef.current) {
      const dx = lx - pin.x;
      const dy = ly - pin.y;
      if (dx * dx + dy * dy <= 22 * 22) {
        return pin.id;
      }
    }
    return null;
  };

  // Non-passive wheel listener for smooth cursor-centered zoom anywhere on the canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      // Hold Shift + Wheel to micro-step thimble by 1 LC; normal Wheel zooms toward cursor
      if (e.shiftKey) {
        const lc = propsRef.current.pitch / propsRef.current.divisions;
        const stepSign = e.deltaY > 0 ? 1 : -1;
        const minGap = propsRef.current.specimenActive ? propsRef.current.specimenDiameterMm : 0;
        const next = Math.max(
          minGap,
          Math.min(MAX_GAP_MM, Number((propsRef.current.targetGapMm + stepSign * lc).toFixed(4)))
        );
        if (next === minGap && stepSign < 0 && propsRef.current.specimenActive) {
          ratchetPulseRef.current = 1.0;
          playRatchetClickSound(2);
          onRatchetClamped?.();
        }
        onUserChangeGap(next);
        return;
      }

      const zoomFactor = e.deltaY < 0 ? 1.16 : 1 / 1.16;
      const nextZoom = cameraTargetRef.current.zoom * zoomFactor;
      zoomTowardScreenPoint(nextZoom, e.clientX, e.clientY);
    };

    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [onUserChangeGap, onRatchetClamped]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // 2-finger pinch-to-zoom initialization
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const midLog = toLogical(midX, midY, true);
      pinchStartRef.current = {
        dist: Math.max(10, dist),
        zoom: cameraTargetRef.current.zoom,
        midLogicalX: midLog.x,
        midLogicalY: midLog.y,
      };
      dragStateRef.current.mode = 'none';
      return;
    }

    const { x, y } = toLogical(e.clientX, e.clientY);

    // Check anatomy pin hit first (unless explicitly in Pan mode)
    if (propsRef.current.interactionTool === 'smart') {
      const pinHit = hitTestPin(x, y);
      if (pinHit) {
        onSelectAnatomy(pinHit);
        return;
      }
    }

    // Decide between thimble rotation vs camera pan
    const wantThimble =
      propsRef.current.interactionTool === 'smart' &&
      e.button === 0 &&
      isOverThimbleArea(x, y);

    if (wantThimble) {
      dragStateRef.current = {
        mode: 'thimble',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startLogicalY: y,
        startGap: propsRef.current.targetGapMm,
        startPanX: cameraTargetRef.current.panX,
        startPanY: cameraTargetRef.current.panY,
        clampedNotified: false,
      };
      setCursorMode('ns-resize');
    } else {
      dragStateRef.current = {
        mode: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startLogicalY: y,
        startGap: propsRef.current.targetGapMm,
        startPanX: cameraTargetRef.current.panX,
        startPanY: cameraTargetRef.current.panY,
        clampedNotified: false,
      };
      setCursorMode('grabbing');
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Handle 2-finger pinch-to-zoom
    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const nextZoom = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist))
      );
      zoomTowardScreenPoint(nextZoom, midX, midY);
      return;
    }

    if (dragStateRef.current.mode === 'thimble') {
      const { y } = toLogical(e.clientX, e.clientY);
      const dy = y - dragStateRef.current.startLogicalY;
      const pitchVal = propsRef.current.pitch;
      const lc = pitchVal / propsRef.current.divisions;
      const deltaMm = (dy / 135) * pitchVal;
      const minGap = propsRef.current.specimenActive ? propsRef.current.specimenDiameterMm : 0;
      let nextGap = dragStateRef.current.startGap + deltaMm;

      if (nextGap <= minGap) {
        nextGap = minGap;
        if (
          propsRef.current.specimenActive &&
          !dragStateRef.current.clampedNotified &&
          deltaMm < -lc * 0.5
        ) {
          dragStateRef.current.clampedNotified = true;
          ratchetPulseRef.current = 1.0;
          playRatchetClickSound(3);
          onRatchetClamped?.();
        }
      } else {
        dragStateRef.current.clampedNotified = false;
      }

      nextGap = Math.max(minGap, Math.min(MAX_GAP_MM, nextGap));
      const quantized = Math.round(nextGap / lc) * lc;
      const finalGap = Math.max(minGap, Math.min(MAX_GAP_MM, Number(quantized.toFixed(4))));
      onUserChangeGap(finalGap);
      return;
    }

    if (dragStateRef.current.mode === 'pan') {
      const dxScreen = e.clientX - dragStateRef.current.startClientX;
      const dyScreen = e.clientY - dragStateRef.current.startClientY;
      const eff = getEffScale(cameraTargetRef.current.zoom);
      const nextPanX = dragStateRef.current.startPanX + dxScreen / eff;
      const nextPanY = dragStateRef.current.startPanY + dyScreen / eff;
      const clamped = clampPan(nextPanX, nextPanY, cameraTargetRef.current.zoom);
      cameraTargetRef.current = {
        zoom: cameraTargetRef.current.zoom,
        ...clamped,
      };
      return;
    }

    // Hover cursor feedback
    const { x, y } = toLogical(e.clientX, e.clientY);
    if (propsRef.current.interactionTool === 'pan') {
      hoveredPartRef.current = null;
      setCursorMode('grab');
      return;
    }

    const pinHit = hitTestPin(x, y);
    hoveredPartRef.current = pinHit;
    if (pinHit) {
      setCursorMode('pointer');
    } else if (isOverThimbleArea(x, y)) {
      setCursorMode('ns-resize');
    } else if (cameraTargetRef.current.zoom > 1.02) {
      setCursorMode('grab');
    } else {
      setCursorMode('default');
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (dragStateRef.current.mode !== 'none') {
      dragStateRef.current.mode = 'none';
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      setCursorMode(propsRef.current.interactionTool === 'pan' ? 'grab' : 'default');
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (cameraTargetRef.current.zoom >= 2.2) {
      handleResetView();
    } else {
      zoomTowardScreenPoint(2.6, e.clientX, e.clientY);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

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
      const baseScale = Math.min((width - 8) / LOGICAL_W, (height - 8) / LOGICAL_H);
      viewportSizeRef.current = { width, height, baseScale };
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();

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

    const drawSpecimen = (
      c: CanvasRenderingContext2D,
      specId: SpecimenId,
      diameterMm: number,
      spindleLeftX: number
    ) => {
      const spec = SPECIMENS[specId];
      const specW = Math.max(3, diameterMm * GAP_PX_PER_MM);
      const leftX = ANVIL_RIGHT_X;
      const centerX = leftX + specW / 2;

      c.save();

      if (spec.shape === 'wire') {
        const wireH = 148;
        const topY = AXIS_Y - wireH / 2;
        const grad = c.createLinearGradient(leftX, topY, leftX + specW, topY);
        grad.addColorStop(0, '#7c2d12');
        grad.addColorStop(0.28, '#ea580c');
        grad.addColorStop(0.52, '#fdba74');
        grad.addColorStop(0.75, '#c2410c');
        grad.addColorStop(1, '#431407');

        c.fillStyle = 'rgba(15, 23, 42, 0.14)';
        c.fillRect(leftX + 2, topY + 4, specW, wireH);

        c.fillStyle = grad;
        drawRoundedRect(c, leftX, topY, specW, wireH, Math.min(4, specW / 2));
        c.fill();

        c.beginPath();
        c.ellipse(centerX, topY + 2, specW / 2, Math.min(4.5, specW * 0.28), 0, 0, Math.PI * 2);
        c.fillStyle = '#fb923c';
        c.fill();
        c.strokeStyle = '#7c2d12';
        c.lineWidth = 0.8;
        c.stroke();

        c.strokeStyle = '#7c2d12';
        c.lineWidth = 0.9;
        drawRoundedRect(c, leftX, topY, specW, wireH, Math.min(4, specW / 2));
        c.stroke();
      } else if (spec.shape === 'coin') {
        const coinH = 112;
        const topY = AXIS_Y - coinH / 2;
        const grad = c.createLinearGradient(leftX, topY, leftX, topY + coinH);
        grad.addColorStop(0, '#78350f');
        grad.addColorStop(0.18, '#fbbf24');
        grad.addColorStop(0.45, '#fef3c7');
        grad.addColorStop(0.72, '#d97706');
        grad.addColorStop(1, '#78350f');

        c.fillStyle = grad;
        drawRoundedRect(c, leftX, topY, specW, coinH, 3);
        c.fill();

        c.strokeStyle = 'rgba(120, 53, 15, 0.35)';
        c.lineWidth = 1;
        for (let y = topY + 5; y < topY + coinH - 4; y += 4.5) {
          c.beginPath();
          c.moveTo(leftX + 1, y);
          c.lineTo(leftX + specW - 1, y);
          c.stroke();
        }

        c.strokeStyle = '#92400e';
        c.lineWidth = 1.1;
        drawRoundedRect(c, leftX, topY, specW, coinH, 3);
        c.stroke();
      } else if (spec.shape === 'slide') {
        const slideH = 144;
        const topY = AXIS_Y - slideH / 2;
        const grad = c.createLinearGradient(leftX, topY, leftX + specW, topY + slideH);
        grad.addColorStop(0, 'rgba(186, 230, 253, 0.85)');
        grad.addColorStop(0.35, 'rgba(240, 249, 255, 0.92)');
        grad.addColorStop(0.65, 'rgba(125, 211, 252, 0.78)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0.85)');

        c.fillStyle = grad;
        c.fillRect(leftX, topY, specW, slideH);

        c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(leftX + 1, topY + 26);
        c.lineTo(leftX + specW - 1, topY + 18);
        c.moveTo(leftX + 1, topY + 84);
        c.lineTo(leftX + specW - 1, topY + 76);
        c.stroke();

        c.strokeStyle = '#0284c7';
        c.lineWidth = 1.2;
        c.strokeRect(leftX, topY, specW, slideH);
      } else {
        const r = Math.max(4, specW / 2);
        const radGrad = c.createRadialGradient(
          centerX - r * 0.32,
          AXIS_Y - r * 0.32,
          r * 0.12,
          centerX,
          AXIS_Y,
          r
        );
        radGrad.addColorStop(0, '#e2e8f0');
        radGrad.addColorStop(0.35, '#94a3b8');
        radGrad.addColorStop(0.75, '#475569');
        radGrad.addColorStop(1, '#1e293b');

        c.beginPath();
        c.arc(centerX, AXIS_Y, r, 0, Math.PI * 2);
        c.fillStyle = radGrad;
        c.fill();
        c.strokeStyle = '#334155';
        c.lineWidth = 1.1;
        c.stroke();
      }

      const contactGap = spindleLeftX - (leftX + specW);
      if (contactGap <= 1.2) {
        c.strokeStyle = '#059669';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(leftX, AXIS_Y - 14);
        c.lineTo(leftX, AXIS_Y + 14);
        c.moveTo(leftX + specW, AXIS_Y - 14);
        c.lineTo(leftX + specW, AXIS_Y + 14);
        c.stroke();
      }

      c.restore();
    };

    const drawSleeveAndThimble = (
      c: CanvasRenderingContext2D,
      scaleMm: number,
      pitchVal: PitchOption,
      divN: DivisionsOption,
      inLoupe: boolean,
      highDetail: boolean
    ) => {
      const bevelEdgeX = SLEEVE_ZERO_X + scaleMm * SLEEVE_PX_PER_MM;
      const sleeveR = 25;
      const thimbleR = 35;

      // 1. SLEEVE
      const sleeveGrad = c.createLinearGradient(0, AXIS_Y - sleeveR, 0, AXIS_Y + sleeveR);
      sleeveGrad.addColorStop(0, '#94a3b8');
      sleeveGrad.addColorStop(0.18, '#f1f5f9');
      sleeveGrad.addColorStop(0.42, '#ffffff');
      sleeveGrad.addColorStop(0.75, '#cbd5e1');
      sleeveGrad.addColorStop(1, '#64748b');

      c.fillStyle = sleeveGrad;
      c.fillRect(SLEEVE_LEFT_X, AXIS_Y - sleeveR, SLEEVE_RIGHT_X - SLEEVE_LEFT_X, sleeveR * 2);
      c.strokeStyle = '#475569';
      c.lineWidth = inLoupe ? 0.6 : 1.05;
      c.strokeRect(SLEEVE_LEFT_X, AXIS_Y - sleeveR, SLEEVE_RIGHT_X - SLEEVE_LEFT_X, sleeveR * 2);

      // Horizontal Datum Line
      c.beginPath();
      c.moveTo(SLEEVE_LEFT_X + 6, AXIS_Y);
      c.lineTo(Math.min(SLEEVE_RIGHT_X, bevelEdgeX + 2), AXIS_Y);
      c.strokeStyle = '#0f172a';
      c.lineWidth = inLoupe ? 0.8 : 1.2;
      c.stroke();

      // Sleeve ticks (show every mm numeral when inLoupe OR camera zoomed >= 2.0x!)
      const maxTickMm = 12;
      for (let mm = 0; mm <= maxTickMm; mm++) {
        const tx = SLEEVE_ZERO_X + mm * SLEEVE_PX_PER_MM;
        if (tx > bevelEdgeX + 0.45) break;

        const isFive = mm % 5 === 0;
        const tickLen = isFive ? 11.5 : 7.5;
        c.beginPath();
        c.moveTo(tx, AXIS_Y);
        c.lineTo(tx, AXIS_Y - tickLen);
        c.strokeStyle = '#0f172a';
        c.lineWidth = isFive ? (inLoupe ? 0.72 : 1.15) : inLoupe ? 0.52 : 0.85;
        c.stroke();

        if (isFive || highDetail) {
          c.fillStyle = isFive ? '#020617' : '#334155';
          c.font = isFive
            ? `${highDetail ? '700 5.4px' : '700 9px'} "IBM Plex Mono", monospace`
            : `600 4.1px "IBM Plex Mono", monospace`;
          c.textAlign = 'center';
          c.textBaseline = 'bottom';
          c.fillText(String(mm), tx, AXIS_Y - tickLen - (highDetail ? 1.5 : 2));
        }

        if (pitchVal === 0.5 && mm < maxTickMm) {
          const halfX = SLEEVE_ZERO_X + (mm + 0.5) * SLEEVE_PX_PER_MM;
          if (halfX <= bevelEdgeX + 0.45) {
            c.beginPath();
            c.moveTo(halfX, AXIS_Y);
            c.lineTo(halfX, AXIS_Y + 8.5);
            c.strokeStyle = '#1e293b';
            c.lineWidth = inLoupe ? 0.52 : 0.82;
            c.stroke();
          }
        }
      }

      // 2. THIMBLE
      const bevelLen = 28;
      const drumLen = 104;
      const knurlLen = 50;

      const bevelGrad = c.createLinearGradient(0, AXIS_Y - thimbleR, 0, AXIS_Y + thimbleR);
      bevelGrad.addColorStop(0, '#64748b');
      bevelGrad.addColorStop(0.2, '#e2e8f0');
      bevelGrad.addColorStop(0.45, '#f8fafc');
      bevelGrad.addColorStop(0.75, '#94a3b8');
      bevelGrad.addColorStop(1, '#475569');

      c.beginPath();
      c.moveTo(bevelEdgeX, AXIS_Y - sleeveR - 1);
      c.lineTo(bevelEdgeX + bevelLen, AXIS_Y - thimbleR);
      c.lineTo(bevelEdgeX + bevelLen, AXIS_Y + thimbleR);
      c.lineTo(bevelEdgeX, AXIS_Y + sleeveR + 1);
      c.closePath();
      c.fillStyle = bevelGrad;
      c.fill();
      c.strokeStyle = '#334155';
      c.lineWidth = inLoupe ? 0.6 : 1.05;
      c.stroke();

      const drumX = bevelEdgeX + bevelLen;
      const drumGrad = c.createLinearGradient(0, AXIS_Y - thimbleR, 0, AXIS_Y + thimbleR);
      drumGrad.addColorStop(0, '#475569');
      drumGrad.addColorStop(0.18, '#cbd5e1');
      drumGrad.addColorStop(0.42, '#f8fafc');
      drumGrad.addColorStop(0.68, '#cbd5e1');
      drumGrad.addColorStop(0.88, '#64748b');
      drumGrad.addColorStop(1, '#334155');

      c.fillStyle = drumGrad;
      c.fillRect(drumX, AXIS_Y - thimbleR, drumLen, thimbleR * 2);
      c.strokeStyle = '#334155';
      c.lineWidth = inLoupe ? 0.6 : 1.05;
      c.strokeRect(drumX, AXIS_Y - thimbleR, drumLen, thimbleR * 2);

      const rawDiv = (scaleMm / pitchVal) * divN;
      const cCont = ((rawDiv % divN) + divN) % divN;

      const labelStep = divN === 100 ? 10 : 5;
      const R_eff = sleeveR + 5.5;

      c.save();
      c.beginPath();
      c.moveTo(bevelEdgeX, AXIS_Y - sleeveR - 1);
      c.lineTo(bevelEdgeX + bevelLen + 26, AXIS_Y - thimbleR);
      c.lineTo(bevelEdgeX + bevelLen + 26, AXIS_Y + thimbleR);
      c.lineTo(bevelEdgeX, AXIS_Y + sleeveR + 1);
      c.closePath();
      c.clip();

      for (let d = 0; d < divN; d++) {
        let diff = d - cCont;
        if (diff > divN / 2) diff -= divN;
        if (diff < -divN / 2) diff += divN;

        const theta = (diff / divN) * Math.PI * 2;
        const cosT = Math.cos(theta);
        if (cosT <= 0.12) continue;

        const yPos = AXIS_Y - R_eff * Math.sin(theta);
        const isMajor = d % labelStep === 0;
        const isFive = d % 5 === 0;
        const tickW = isMajor ? 14 : isFive ? 10.5 : 7;

        const isZeroMark = d === 0;
        const highlightZero =
          highDetail &&
          propsRef.current.activeModule === 3 &&
          propsRef.current.reading.trueGapMm < 0.005 &&
          isZeroMark;

        c.beginPath();
        c.moveTo(bevelEdgeX + 0.5, yPos);
        c.lineTo(bevelEdgeX + tickW, yPos);
        c.strokeStyle = highlightZero
          ? propsRef.current.zeroErrorSteps === 0
            ? '#059669'
            : '#e11d48'
          : `rgba(15, 23, 42, ${Math.min(1, cosT * 1.15)})`;
        c.lineWidth = highlightZero
          ? 1.2
          : isMajor
          ? highDetail
            ? 0.85
            : 1.25
          : highDetail
          ? 0.45
          : 0.78;
        c.stroke();

        if (isMajor || (highDetail && divN === 100 && isFive && Math.abs(diff) <= 12)) {
          c.save();
          c.translate(bevelEdgeX + 16.5, yPos);
          c.scale(1, Math.max(0.35, cosT));
          c.fillStyle = highlightZero
            ? propsRef.current.zeroErrorSteps === 0
              ? '#047857'
              : '#be123c'
            : `rgba(2, 6, 23, ${Math.min(1, cosT * 1.15)})`;
          c.font = isMajor
            ? `${highDetail ? '700 5.3px' : '700 8.5px'} "IBM Plex Mono", monospace`
            : `600 4.0px "IBM Plex Mono", monospace`;
          c.textAlign = 'left';
          c.textBaseline = 'middle';
          c.fillText(String(d), 0, 0);
          c.restore();
        }
      }
      c.restore();

      // 3. KNURLED GRIP & RATCHET KNOB
      if (!inLoupe) {
        const knurlX = drumX + drumLen - knurlLen;
        const knurlR = thimbleR + 1.5;

        c.save();
        drawRoundedRect(c, knurlX, AXIS_Y - knurlR, knurlLen, knurlR * 2, 3);
        c.clip();

        const knurlGrad = c.createLinearGradient(0, AXIS_Y - knurlR, 0, AXIS_Y + knurlR);
        knurlGrad.addColorStop(0, '#334155');
        knurlGrad.addColorStop(0.25, '#94a3b8');
        knurlGrad.addColorStop(0.5, '#e2e8f0');
        knurlGrad.addColorStop(0.75, '#64748b');
        knurlGrad.addColorStop(1, '#1e293b');
        c.fillStyle = knurlGrad;
        c.fillRect(knurlX, AXIS_Y - knurlR, knurlLen, knurlR * 2);

        const phaseOffset = ((cCont / divN) * 60) % 10;
        c.strokeStyle = 'rgba(15, 23, 42, 0.34)';
        c.lineWidth = 1;
        for (let y = AXIS_Y - knurlR - 50 + phaseOffset; y < AXIS_Y + knurlR + 50; y += 7) {
          c.beginPath();
          c.moveTo(knurlX, y);
          c.lineTo(knurlX + knurlLen, y + 36);
          c.stroke();

          c.beginPath();
          c.moveTo(knurlX, y + 36);
          c.lineTo(knurlX + knurlLen, y);
          c.stroke();
        }
        c.restore();

        c.strokeStyle = '#334155';
        c.lineWidth = 1.2;
        drawRoundedRect(c, knurlX, AXIS_Y - knurlR, knurlLen, knurlR * 2, 3);
        c.stroke();

        const capX = drumX + drumLen;
        const ratchetStemW = 16;
        const ratchetKnobX = capX + ratchetStemW;
        const ratchetKnobW = 36;
        const ratchetR = 17;

        const stemGrad = c.createLinearGradient(0, AXIS_Y - 12, 0, AXIS_Y + 12);
        stemGrad.addColorStop(0, '#475569');
        stemGrad.addColorStop(0.4, '#f1f5f9');
        stemGrad.addColorStop(1, '#334155');
        c.fillStyle = stemGrad;
        c.fillRect(capX, AXIS_Y - 12, ratchetStemW, 24);
        c.strokeStyle = '#334155';
        c.strokeRect(capX, AXIS_Y - 12, ratchetStemW, 24);

        c.save();
        drawRoundedRect(c, ratchetKnobX, AXIS_Y - ratchetR, ratchetKnobW, ratchetR * 2, 5);
        c.clip();
        const rGrad = c.createLinearGradient(0, AXIS_Y - ratchetR, 0, AXIS_Y + ratchetR);
        rGrad.addColorStop(0, '#1e293b');
        rGrad.addColorStop(0.3, '#cbd5e1');
        rGrad.addColorStop(0.55, '#f8fafc');
        rGrad.addColorStop(0.85, '#64748b');
        rGrad.addColorStop(1, '#0f172a');
        c.fillStyle = rGrad;
        c.fillRect(ratchetKnobX, AXIS_Y - ratchetR, ratchetKnobW, ratchetR * 2);

        const ribShift = ((cCont / divN) * 32) % 6;
        c.strokeStyle = 'rgba(15, 23, 42, 0.35)';
        c.lineWidth = 1.1;
        for (let ry = AXIS_Y - ratchetR - 6 + ribShift; ry < AXIS_Y + ratchetR + 6; ry += 5) {
          c.beginPath();
          c.moveTo(ratchetKnobX + 3, ry);
          c.lineTo(ratchetKnobX + ratchetKnobW - 4, ry);
          c.stroke();
        }
        c.restore();

        c.strokeStyle = '#334155';
        c.lineWidth = 1.2;
        drawRoundedRect(c, ratchetKnobX, AXIS_Y - ratchetR, ratchetKnobW, ratchetR * 2, 5);
        c.stroke();

        // Subtle vertical drag arrow cue next to thimble
        const cueX = drumX + 36;
        c.save();
        c.fillStyle = 'rgba(5, 150, 105, 0.78)';
        c.beginPath();
        c.moveTo(cueX, AXIS_Y - thimbleR - 13);
        c.lineTo(cueX - 4.5, AXIS_Y - thimbleR - 6);
        c.lineTo(cueX + 4.5, AXIS_Y - thimbleR - 6);
        c.closePath();
        c.fill();

        c.beginPath();
        c.moveTo(cueX, AXIS_Y + thimbleR + 13);
        c.lineTo(cueX - 4.5, AXIS_Y + thimbleR + 6);
        c.lineTo(cueX + 4.5, AXIS_Y + thimbleR + 6);
        c.closePath();
        c.fill();
        c.restore();
      }
    };

    const drawFrameAndSpindle = (
      c: CanvasRenderingContext2D,
      gapMm: number,
      pitchVal: PitchOption,
      divN: DivisionsOption
    ) => {
      const spindleLeftX = ANVIL_RIGHT_X + gapMm * GAP_PX_PER_MM;

      // Ground shadow
      c.save();
      c.beginPath();
      c.ellipse(230, 408, 162, 13, 0, 0, Math.PI * 2);
      c.fillStyle = 'rgba(15, 23, 42, 0.08)';
      c.fill();
      c.restore();

      // 1. SPINDLE
      const spindleR = 13;
      const spindleGrad = c.createLinearGradient(0, AXIS_Y - spindleR, 0, AXIS_Y + spindleR);
      spindleGrad.addColorStop(0, '#64748b');
      spindleGrad.addColorStop(0.24, '#e2e8f0');
      spindleGrad.addColorStop(0.46, '#ffffff');
      spindleGrad.addColorStop(0.75, '#94a3b8');
      spindleGrad.addColorStop(1, '#334155');

      c.fillStyle = spindleGrad;
      c.fillRect(spindleLeftX, AXIS_Y - spindleR, SLEEVE_LEFT_X - spindleLeftX + 6, spindleR * 2);
      c.strokeStyle = '#334155';
      c.lineWidth = 1.1;
      c.strokeRect(
        spindleLeftX,
        AXIS_Y - spindleR,
        SLEEVE_LEFT_X - spindleLeftX + 6,
        spindleR * 2
      );
      c.fillStyle = '#334155';
      c.fillRect(spindleLeftX, AXIS_Y - spindleR, 4, spindleR * 2);

      // 2. ANVIL
      const anvilLeftX = 128;
      const anvilR = 13.5;
      const anvilGrad = c.createLinearGradient(0, AXIS_Y - anvilR, 0, AXIS_Y + anvilR);
      anvilGrad.addColorStop(0, '#475569');
      anvilGrad.addColorStop(0.25, '#e2e8f0');
      anvilGrad.addColorStop(0.48, '#ffffff');
      anvilGrad.addColorStop(0.8, '#94a3b8');
      anvilGrad.addColorStop(1, '#334155');

      c.fillStyle = anvilGrad;
      c.fillRect(anvilLeftX, AXIS_Y - anvilR, ANVIL_RIGHT_X - anvilLeftX, anvilR * 2);
      c.strokeStyle = '#334155';
      c.lineWidth = 1.1;
      c.strokeRect(anvilLeftX, AXIS_Y - anvilR, ANVIL_RIGHT_X - anvilLeftX, anvilR * 2);
      c.fillStyle = '#334155';
      c.fillRect(ANVIL_RIGHT_X - 4, AXIS_Y - anvilR, 4, anvilR * 2);

      // 3. U-SHAPED FRAME
      c.save();
      c.beginPath();
      c.moveTo(134, AXIS_Y - 24);
      c.lineTo(106, AXIS_Y - 24);
      c.bezierCurveTo(48, AXIS_Y - 20, 42, 275, 94, 352);
      c.bezierCurveTo(140, 414, 306, 414, 350, 338);
      c.bezierCurveTo(375, 294, 376, AXIS_Y + 34, 376, AXIS_Y + 26);
      c.lineTo(376, AXIS_Y - 26);
      c.lineTo(334, AXIS_Y - 26);
      c.lineTo(334, AXIS_Y + 26);
      c.bezierCurveTo(330, 285, 312, 334, 226, 338);
      c.bezierCurveTo(140, 342, 114, 282, 116, AXIS_Y + 28);
      c.lineTo(134, AXIS_Y + 24);
      c.closePath();

      const frameGrad = c.createLinearGradient(50, AXIS_Y - 30, 360, 400);
      frameGrad.addColorStop(0, '#cbd5e1');
      frameGrad.addColorStop(0.28, '#f8fafc');
      frameGrad.addColorStop(0.55, '#94a3b8');
      frameGrad.addColorStop(0.82, '#e2e8f0');
      frameGrad.addColorStop(1, '#64748b');
      c.fillStyle = frameGrad;
      c.fill();
      c.lineWidth = 2.2;
      c.strokeStyle = '#334155';
      c.stroke();

      c.beginPath();
      c.moveTo(106, AXIS_Y + 20);
      c.bezierCurveTo(66, AXIS_Y + 26, 64, 278, 108, 340);
      c.bezierCurveTo(148, 394, 294, 394, 334, 326);
      c.bezierCurveTo(354, 292, 358, 245, 356, AXIS_Y + 36);
      c.bezierCurveTo(344, 298, 316, 354, 226, 358);
      c.bezierCurveTo(132, 362, 98, 296, 106, AXIS_Y + 20);
      c.closePath();

      const inlayGrad = c.createLinearGradient(75, 220, 345, 385);
      inlayGrad.addColorStop(0, '#0f172a');
      inlayGrad.addColorStop(0.5, '#1e3a5f');
      inlayGrad.addColorStop(1, '#0f172a');
      c.fillStyle = inlayGrad;
      c.fill();
      c.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      c.lineWidth = 1.2;
      c.stroke();

      const lc = pitchVal / divN;
      c.fillStyle = '#e0f2fe';
      c.font = '700 10.5px "IBM Plex Mono", monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(`0–12 mm`, 222, 369);
      c.fillStyle = '#7dd3fc';
      c.font = '600 9.5px "IBM Plex Mono", monospace';
      c.fillText(`LC = ${formatMm(lc, getDecimalsForLC(lc))} mm`, 222, 383);
      c.restore();

      // 4. LOCK NUT COLLAR
      const collarX = 334;
      const collarW = 40;
      const collarR = 27;
      const collarGrad = c.createLinearGradient(0, AXIS_Y - collarR, 0, AXIS_Y + collarR);
      collarGrad.addColorStop(0, '#475569');
      collarGrad.addColorStop(0.25, '#e2e8f0');
      collarGrad.addColorStop(0.5, '#ffffff');
      collarGrad.addColorStop(0.8, '#94a3b8');
      collarGrad.addColorStop(1, '#334155');

      c.fillStyle = collarGrad;
      drawRoundedRect(c, collarX, AXIS_Y - collarR, collarW, collarR * 2, 4);
      c.fill();
      c.strokeStyle = '#334155';
      c.lineWidth = 1.2;
      c.stroke();

      c.strokeStyle = 'rgba(51, 65, 85, 0.25)';
      c.lineWidth = 1;
      for (let kx = collarX + 8; kx < collarX + collarW - 6; kx += 5) {
        c.beginPath();
        c.moveTo(kx, AXIS_Y - collarR + 3);
        c.lineTo(kx, AXIS_Y + collarR - 3);
        c.stroke();
      }
    };

    const drawZoomLoupe = (
      c: CanvasRenderingContext2D,
      scaleMm: number,
      pitchVal: PitchOption,
      divN: DivisionsOption,
      currentReading: MetrologyReading,
      copy: (typeof TRANSLATIONS)['bn'],
      hideSpoilers: boolean
    ) => {
      const loupeX = 638;
      const loupeY = 348;
      const loupeR = 104;
      const zoom = 3.5;

      const bevelEdgeX = SLEEVE_ZERO_X + scaleMm * SLEEVE_PX_PER_MM;

      // Dashed optical tether lines
      c.save();
      c.setLineDash([4, 4]);
      c.strokeStyle = 'rgba(2, 132, 199, 0.45)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(bevelEdgeX - 8, AXIS_Y + 26);
      c.lineTo(loupeX - loupeR * 0.72, loupeY - loupeR * 0.68);
      c.moveTo(bevelEdgeX + 18, AXIS_Y + 34);
      c.lineTo(loupeX + loupeR * 0.56, loupeY - loupeR * 0.82);
      c.stroke();
      c.setLineDash([]);

      c.strokeStyle = 'rgba(2, 132, 199, 0.65)';
      c.lineWidth = 1.4;
      drawRoundedRect(c, bevelEdgeX - 24, AXIS_Y - 22, 48, 44, 8);
      c.stroke();
      c.restore();

      // Loupe soft shadow
      c.save();
      c.shadowColor = 'rgba(15, 23, 42, 0.18)';
      c.shadowBlur = 20;
      c.shadowOffsetY = 7;
      c.beginPath();
      c.arc(loupeX, loupeY, loupeR + 6, 0, Math.PI * 2);
      c.fillStyle = '#ffffff';
      c.fill();
      c.restore();

      c.save();
      c.beginPath();
      c.arc(loupeX, loupeY, loupeR, 0, Math.PI * 2);
      c.clip();

      c.fillStyle = '#f0f9ff';
      c.fillRect(loupeX - loupeR, loupeY - loupeR, loupeR * 2, loupeR * 2);

      c.save();
      c.translate(loupeX - 8, loupeY + 2);
      c.scale(zoom, zoom);
      c.translate(-bevelEdgeX, -AXIS_Y);

      drawSleeveAndThimble(c, scaleMm, pitchVal, divN, true, true);

      // Glowing Sky-Blue Indicator Pin (cleanly positioned below top badge)
      const linearMarkX = SLEEVE_ZERO_X + currentReading.linearScaleL * SLEEVE_PX_PER_MM;
      if (linearMarkX <= bevelEdgeX + 1 && !currentReading.isNegativeUnderZero) {
        c.save();
        const pinTopY = AXIS_Y - 15;
        c.strokeStyle = 'rgba(14, 165, 233, 0.92)';
        c.lineWidth = 1.0;
        c.shadowColor = '#0284c7';
        c.shadowBlur = 4;
        c.beginPath();
        c.moveTo(linearMarkX, pinTopY + 3);
        c.lineTo(linearMarkX, AXIS_Y);
        c.stroke();

        c.beginPath();
        c.arc(linearMarkX, pinTopY + 1.5, 2.0, 0, Math.PI * 2);
        c.fillStyle = '#0284c7';
        c.fill();
        c.strokeStyle = '#ffffff';
        c.lineWidth = 0.55;
        c.stroke();
        c.restore();
      }

      // Glowing Emerald-Green Horizontal Datum Laser
      c.save();
      c.strokeStyle = 'rgba(5, 150, 105, 0.95)';
      c.lineWidth = 1.0;
      c.shadowColor = '#10b981';
      c.shadowBlur = 5;
      c.beginPath();
      c.moveTo(bevelEdgeX - 24, AXIS_Y);
      c.lineTo(bevelEdgeX + 27, AXIS_Y);
      c.stroke();

      c.beginPath();
      c.arc(bevelEdgeX + 0.5, AXIS_Y, 1.7, 0, Math.PI * 2);
      c.fillStyle = '#10b981';
      c.fill();
      c.restore();

      c.restore(); // exit 3.5x transform

      const glassGrad = c.createRadialGradient(
        loupeX - loupeR * 0.35,
        loupeY - loupeR * 0.38,
        10,
        loupeX,
        loupeY,
        loupeR
      );
      glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
      glassGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.0)');
      glassGrad.addColorStop(1, 'rgba(14, 165, 233, 0.08)');
      c.fillStyle = glassGrad;
      c.fillRect(loupeX - loupeR, loupeY - loupeR, loupeR * 2, loupeR * 2);

      // Top title ribbon
      c.fillStyle = 'rgba(255, 255, 255, 0.94)';
      drawRoundedRect(c, loupeX - 52, loupeY - loupeR + 8, 104, 20, 10);
      c.fill();
      c.strokeStyle = '#bae6fd';
      c.lineWidth = 1;
      c.stroke();
      c.fillStyle = '#0369a1';
      c.font = '700 10.5px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(copy.canvasHints.loupeTitle, loupeX, loupeY - loupeR + 18);

      // Bottom readout pills
      const bottomY = loupeY + loupeR - 22;
      const dec = getDecimalsForLC(currentReading.leastCount);

      if (!hideSpoilers) {
        c.fillStyle = 'rgba(240, 249, 255, 0.95)';
        drawRoundedRect(c, loupeX - 82, bottomY - 10, 76, 20, 10);
        c.fill();
        c.strokeStyle = '#38bdf8';
        c.lineWidth = 1;
        c.stroke();
        c.fillStyle = '#0369a1';
        c.font = '700 10px "IBM Plex Mono", monospace';
        c.textAlign = 'center';
        c.fillText(`L=${formatMm(currentReading.linearScaleL, dec)}`, loupeX - 44, bottomY);

        c.fillStyle = 'rgba(236, 253, 245, 0.95)';
        drawRoundedRect(c, loupeX + 4, bottomY - 10, 76, 20, 10);
        c.fill();
        c.strokeStyle = '#10b981';
        c.lineWidth = 1;
        c.stroke();
        c.fillStyle = '#047857';
        c.fillText(`C=${currentReading.circularDivC}`, loupeX + 42, bottomY);
      } else {
        c.fillStyle = 'rgba(255, 255, 255, 0.94)';
        drawRoundedRect(c, loupeX - 68, bottomY - 10, 136, 20, 10);
        c.fill();
        c.strokeStyle = '#0284c7';
        c.lineWidth = 1;
        c.stroke();
        c.fillStyle = '#0f172a';
        c.font = '600 10px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
        c.textAlign = 'center';
        c.fillText(`${copy.canvasHints.linearPin} · C`, loupeX, bottomY);
      }

      c.restore();

      c.beginPath();
      c.arc(loupeX, loupeY, loupeR + 3, 0, Math.PI * 2);
      c.strokeStyle = '#0284c7';
      c.lineWidth = 4.5;
      c.stroke();

      c.beginPath();
      c.arc(loupeX, loupeY, loupeR + 5.5, 0, Math.PI * 2);
      c.strokeStyle = '#bae6fd';
      c.lineWidth = 1.8;
      c.stroke();
    };

    const drawAnatomyPins = (
      c: CanvasRenderingContext2D,
      scaleMm: number,
      gapMm: number,
      selected: AnatomyPartId,
      copy: (typeof TRANSLATIONS)['bn']
    ) => {
      const bevelEdgeX = SLEEVE_ZERO_X + scaleMm * SLEEVE_PX_PER_MM;
      const spindleMidX = Math.min(322, ANVIL_RIGHT_X + gapMm * GAP_PX_PER_MM + 44);
      const thimbleCenterX = bevelEdgeX + 76;
      const ratchetCenterX = bevelEdgeX + 164;

      const pins: PinHitbox[] = [
        { id: 'uFrame', num: 1, x: 76, y: 416, anchorX: 125, anchorY: 362 },
        { id: 'anvil', num: 2, x: 126, y: 66, anchorX: 148, anchorY: AXIS_Y - 14 },
        { id: 'spindle', num: 3, x: 258, y: 66, anchorX: spindleMidX, anchorY: AXIS_Y - 13 },
        { id: 'sleeve', num: 4, x: 418, y: 58, anchorX: 412, anchorY: AXIS_Y - 25 },
        {
          id: 'thimble',
          num: 5,
          x: Math.min(620, thimbleCenterX),
          y: 58,
          anchorX: Math.min(620, thimbleCenterX),
          anchorY: AXIS_Y - 35,
        },
        {
          id: 'ratchet',
          num: 6,
          x: Math.min(755, ratchetCenterX),
          y: 96,
          anchorX: Math.min(755, ratchetCenterX),
          anchorY: AXIS_Y - 17,
        },
      ];

      pinHitboxesRef.current = pins;

      for (const pin of pins) {
        const isSelected = pin.id === selected;
        const isHovered = pin.id === hoveredPartRef.current;

        c.save();
        c.beginPath();
        c.moveTo(pin.anchorX, pin.anchorY);
        c.lineTo(pin.x, pin.y);
        c.strokeStyle = isSelected ? '#059669' : isHovered ? '#0284c7' : '#64748b';
        c.lineWidth = isSelected ? 2.2 : 1.4;
        c.setLineDash(isSelected ? [] : [3, 3]);
        c.stroke();
        c.setLineDash([]);

        c.beginPath();
        c.arc(pin.anchorX, pin.anchorY, 3.5, 0, Math.PI * 2);
        c.fillStyle = isSelected ? '#059669' : '#0284c7';
        c.fill();

        c.beginPath();
        c.arc(pin.x, pin.y, isSelected ? 14.5 : 12.5, 0, Math.PI * 2);
        c.fillStyle = isSelected ? '#059669' : isHovered ? '#0284c7' : '#ffffff';
        c.fill();
        c.strokeStyle = isSelected ? '#047857' : '#0284c7';
        c.lineWidth = 2;
        c.stroke();

        c.fillStyle = isSelected || isHovered ? '#ffffff' : '#0f172a';
        c.font = '700 11.5px "IBM Plex Mono", monospace';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(String(pin.num), pin.x, pin.y + 0.5);

        const label = copy.anatomy[pin.id].shortLabel;
        c.font = '600 11px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
        const labelW = c.measureText(label).width + 14;
        const labelY = pin.id === 'uFrame' ? pin.y + 25 : pin.y - 24;
        const labelX = Math.max(labelW / 2 + 8, Math.min(LOGICAL_W - labelW / 2 - 8, pin.x));

        c.fillStyle = isSelected ? '#ecfdf5' : 'rgba(255, 255, 255, 0.94)';
        drawRoundedRect(c, labelX - labelW / 2, labelY - 10.5, labelW, 21, 8);
        c.fill();
        c.strokeStyle = isSelected ? '#059669' : '#bae6fd';
        c.lineWidth = isSelected ? 1.5 : 1;
        c.stroke();

        c.fillStyle = isSelected ? '#065f46' : '#0f172a';
        c.fillText(label, labelX, labelY + 0.5);
        c.restore();
      }
    };

    const drawDimensionCallouts = (
      c: CanvasRenderingContext2D,
      gapMm: number,
      scaleMm: number,
      pitchVal: PitchOption,
      copy: (typeof TRANSLATIONS)['bn'],
      hideSpoilers: boolean
    ) => {
      const spindleLeftX = ANVIL_RIGHT_X + gapMm * GAP_PX_PER_MM;

      if (gapMm > 0.04) {
        const dimY = AXIS_Y - 44;
        c.save();
        c.strokeStyle = '#0284c7';
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(ANVIL_RIGHT_X, AXIS_Y - 18);
        c.lineTo(ANVIL_RIGHT_X, dimY - 4);
        c.moveTo(spindleLeftX, AXIS_Y - 18);
        c.lineTo(spindleLeftX, dimY - 4);
        c.moveTo(ANVIL_RIGHT_X, dimY);
        c.lineTo(spindleLeftX, dimY);
        c.stroke();

        const midX = (ANVIL_RIGHT_X + spindleLeftX) / 2;
        const text = hideSpoilers
          ? `${copy.canvasHints.spindleGap}: ? mm`
          : `${formatMm(gapMm, 2)} mm`;
        c.font = '700 11.5px "IBM Plex Mono", "Hind Siliguri", monospace';
        const tw = c.measureText(text).width + 16;
        c.fillStyle = '#ffffff';
        drawRoundedRect(c, midX - tw / 2, dimY - 25, tw, 20, 6);
        c.fill();
        c.strokeStyle = '#bae6fd';
        c.lineWidth = 1;
        c.stroke();
        c.fillStyle = '#0369a1';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(text, midX, dimY - 15);
        c.restore();
      } else if (propsRef.current.activeModule === 3) {
        const bx = ANVIL_RIGHT_X;
        const by = AXIS_Y - 46;
        c.save();
        const text = copy.canvasHints.jawsClosed;
        c.font = '700 11.5px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
        const tw = c.measureText(text).width + 20;
        const clampedX = Math.max(tw / 2 + 12, bx);
        c.fillStyle = '#ecfdf5';
        drawRoundedRect(c, clampedX - tw / 2, by - 12, tw, 24, 12);
        c.fill();
        c.strokeStyle = '#10b981';
        c.lineWidth = 1.2;
        c.stroke();
        c.fillStyle = '#065f46';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(text, clampedX, by);
        c.restore();
      }

      if (pitchFlashRef.current > 0.02) {
        const alpha = Math.min(1, pitchFlashRef.current * 1.4);
        const bx = SLEEVE_ZERO_X + scaleMm * SLEEVE_PX_PER_MM;
        c.save();
        c.globalAlpha = alpha;
        const label = `${copy.canvasHints.pitchAdvance} (${pitchVal.toFixed(1)} mm)`;
        c.font = '700 12px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
        const tw = c.measureText(label).width + 22;
        const cx = Math.min(LOGICAL_W - tw / 2 - 14, Math.max(tw / 2 + 14, bx));
        const cy = AXIS_Y + 60;
        c.fillStyle = '#ecfdf5';
        drawRoundedRect(c, cx - tw / 2, cy - 13, tw, 26, 13);
        c.fill();
        c.strokeStyle = '#059669';
        c.lineWidth = 1.5;
        c.stroke();
        c.fillStyle = '#065f46';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(label, cx, cy);
        c.restore();
      }

      if (ratchetPulseRef.current > 0.01) {
        const p = ratchetPulseRef.current;
        const bevelEdgeX = SLEEVE_ZERO_X + scaleMm * SLEEVE_PX_PER_MM;
        const rx = Math.min(LOGICAL_W - 36, bevelEdgeX + 166);
        const ry = AXIS_Y;

        c.save();
        const progress = 1 - p;
        for (let i = 0; i < 2; i++) {
          const ringR = 20 + ((progress + i * 0.25) % 1) * 34;
          const ringAlpha = Math.max(0, (1 - ringR / 56) * p);
          c.beginPath();
          c.arc(rx, ry, ringR, 0, Math.PI * 2);
          c.strokeStyle = `rgba(5, 150, 105, ${ringAlpha})`;
          c.lineWidth = 2;
          c.stroke();
        }

        c.globalAlpha = Math.min(1, p * 2.2);
        const text = copy.canvasHints.ratchetClick;
        c.font = '700 12px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
        const tw = c.measureText(text).width + 22;
        const bx = Math.min(LOGICAL_W - tw / 2 - 12, Math.max(tw / 2 + 12, rx - 20));
        const by = ry - 50 - progress * 8;
        c.fillStyle = '#059669';
        drawRoundedRect(c, bx - tw / 2, by - 13, tw, 26, 13);
        c.fill();
        c.fillStyle = '#ffffff';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(text, bx, by);
        c.restore();
      }
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const p = propsRef.current;
      const copy = TRANSLATIONS[p.lang];

      // Smooth 60 FPS spring interpolation for gauge & camera zoom/pan
      const lerp = 1 - Math.exp(-16 * dt);
      animGapRef.current += (p.targetGapMm - animGapRef.current) * lerp;
      if (Math.abs(p.targetGapMm - animGapRef.current) < 0.0005) {
        animGapRef.current = p.targetGapMm;
      }

      animZeroErrRef.current += (p.zeroErrorSteps - animZeroErrRef.current) * lerp;
      if (Math.abs(p.zeroErrorSteps - animZeroErrRef.current) < 0.005) {
        animZeroErrRef.current = p.zeroErrorSteps;
      }

      const camT = cameraTargetRef.current;
      const camA = cameraAnimRef.current;
      camA.zoom += (camT.zoom - camA.zoom) * lerp;
      camA.panX += (camT.panX - camA.panX) * lerp;
      camA.panY += (camT.panY - camA.panY) * lerp;
      if (Math.abs(camT.zoom - camA.zoom) < 0.001) camA.zoom = camT.zoom;
      if (Math.abs(camT.panX - camA.panX) < 0.05) camA.panX = camT.panX;
      if (Math.abs(camT.panY - camA.panY) < 0.05) camA.panY = camT.panY;

      if (ratchetPulseRef.current > 0) {
        ratchetPulseRef.current = Math.max(0, ratchetPulseRef.current - dt * 0.55);
      }
      if (pitchFlashRef.current > 0) {
        pitchFlashRef.current = Math.max(0, pitchFlashRef.current - dt * 0.65);
      }

      const baseScale = Math.min((width - 8) / LOGICAL_W, (height - 8) / LOGICAL_H);
      viewportSizeRef.current = { width, height, baseScale };
      const effScale = baseScale * camA.zoom;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Studio light-blue backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#f8fcff');
      bgGrad.addColorStop(1, '#f0f9ff');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Dynamic metrology coordinate grid that scales & pans smoothly with camera!
      const gridStepPx = 28 * camA.zoom;
      const originScreenX = width / 2 + camA.panX * effScale;
      const originScreenY = height / 2 + camA.panY * effScale;
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
      ctx.lineWidth = 1;
      const startX = ((originScreenX % gridStepPx) + gridStepPx) % gridStepPx;
      const startY = ((originScreenY % gridStepPx) + gridStepPx) % gridStepPx;
      for (let gx = startX; gx < width; gx += gridStepPx) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = startY; gy < height; gy += gridStepPx) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // Apply full interactive camera transform (zoom + pan)
      ctx.translate(width / 2, height / 2);
      ctx.scale(effScale, effScale);
      ctx.translate(camA.panX - LOGICAL_W / 2, camA.panY - LOGICAL_H / 2);

      const lc = p.pitch / p.divisions;
      const scaleMm = animGapRef.current + animZeroErrRef.current * lc;
      const spindleLeftX = ANVIL_RIGHT_X + animGapRef.current * GAP_PX_PER_MM;
      const highDetail = camA.zoom >= 1.95;

      // 1. U-Frame, Anvil, Spindle & Collar
      drawFrameAndSpindle(ctx, animGapRef.current, p.pitch, p.divisions);

      // 2. Specimen
      if (p.specimenActive) {
        drawSpecimen(ctx, p.specimenId, p.specimenDiameterMm, spindleLeftX);
      }

      // 3. Sleeve, Thimble, Knurling & Ratchet (auto-switches to crisp micro-numerals when zoomed in!)
      drawSleeveAndThimble(ctx, scaleMm, p.pitch, p.divisions, false, highDetail);

      // 4. Dimension callouts & ratchet feedback
      drawDimensionCallouts(
        ctx,
        animGapRef.current,
        scaleMm,
        p.pitch,
        copy,
        p.hideReadingSpoilers
      );

      // 5. Built-in 3.5x Magnifying Zoom Loupe
      if (p.showLoupe) {
        drawZoomLoupe(
          ctx,
          scaleMm,
          p.pitch,
          p.divisions,
          p.reading,
          copy,
          p.hideReadingSpoilers
        );
      }

      // 6. Module 1 Anatomy Pins
      if (p.activeModule === 1 && p.showAnatomyLabels) {
        drawAnatomyPins(ctx, scaleMm, animGapRef.current, p.selectedAnatomy, copy);
      }

      ctx.restore();

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const copy = TRANSLATIONS[lang];

  return (
    <div className="relative flex flex-col w-full h-full bg-white/95 border border-sky-200 rounded-2xl shadow-sm overflow-hidden">
      {/* Interactive Canvas Toolbar: Mode, Focus Presets, Zoom Controls & 3.5x Loupe */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-sky-100 bg-sky-50/70">
        {/* Left: Interaction Tool Switcher (Rotate Thimble vs Pan Anywhere) + Quick Focus */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center p-0.5 bg-white border border-sky-200 rounded-lg">
            <button
              type="button"
              onClick={() => setInteractionTool('smart')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap ${
                interactionTool === 'smart'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-700 hover:bg-sky-50'
              }`}
            >
              <MoveVertical className="w-3.5 h-3.5" />
              <span>{copy.canvasHints.rotateMode}</span>
            </button>
            <button
              type="button"
              onClick={() => setInteractionTool('pan')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap ${
                interactionTool === 'pan'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-700 hover:bg-sky-50'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              <span>{copy.canvasHints.panMode}</span>
            </button>
          </div>

          {/* Quick Focus Jump Buttons */}
          <div className="hidden sm:inline-flex items-center gap-1 pl-1">
            <button
              type="button"
              onClick={handleResetView}
              className="px-2 py-1 rounded-lg bg-white hover:bg-sky-100 border border-sky-200 text-slate-700 text-[11px] font-semibold transition-colors whitespace-nowrap"
            >
              {copy.canvasHints.focusAll}
            </button>
            <button
              type="button"
              onClick={handleFocusJaw}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-sky-100 border border-sky-200 text-sky-900 text-[11px] font-semibold transition-colors whitespace-nowrap"
            >
              <Crosshair className="w-3 h-3 text-sky-600" />
              <span>{copy.canvasHints.focusJaw}</span>
            </button>
            <button
              type="button"
              onClick={handleFocusScale}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-emerald-50 border border-sky-200 text-emerald-900 text-[11px] font-semibold transition-colors whitespace-nowrap"
            >
              <Crosshair className="w-3 h-3 text-emerald-600" />
              <span>{copy.canvasHints.focusScale}</span>
            </button>
          </div>
        </div>

        {/* Right: Zoom (- / % / + / Fit) + 3.5x Loupe Toggle */}
        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center bg-white border border-sky-200 rounded-lg overflow-hidden">
            <button
              type="button"
              title={copy.canvasHints.zoomOut}
              onClick={() => zoomTowardScreenPoint(cameraTargetRef.current.zoom / 1.3)}
              className="p-1.5 text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono tabular-nums font-bold text-slate-900 border-x border-sky-100 min-w-[46px] text-center">
              {zoomDisplay}%
            </span>
            <button
              type="button"
              title={copy.canvasHints.zoomIn}
              onClick={() => zoomTowardScreenPoint(cameraTargetRef.current.zoom * 1.3)}
              className="p-1.5 text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title={copy.canvasHints.resetView}
              onClick={handleResetView}
              className="p-1.5 text-slate-700 hover:bg-sky-50 hover:text-emerald-700 border-l border-sky-100 transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowLoupe((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 border ${
              showLoupe
                ? 'bg-sky-600 text-white border-sky-600 hover:bg-sky-700'
                : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
            }`}
          >
            {showLoupe ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>
              {copy.canvasHints.toggleLoupe}:{' '}
              {showLoupe ? copy.canvasHints.loupeOn : copy.canvasHints.loupeOff}
            </span>
          </button>
        </div>
      </div>

      {/* Main Maximized 60 FPS High-DPI Canvas Viewport */}
      <div
        ref={containerRef}
        className="relative flex-1 min-h-[460px] lg:min-h-0 w-full select-none touch-none overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={handleDoubleClick}
          className="block w-full h-full"
          style={{ cursor: cursorMode }}
        />

        {/* Quiet Floating Bottom-Left Interaction Guide */}
        <div className="pointer-events-none absolute bottom-2.5 left-3 px-2.5 py-1 rounded-lg bg-white/85 backdrop-blur-xs border border-sky-200/80 text-[11px] font-medium text-slate-700">
          {activeModule === 1 && showAnatomyLabels
            ? copy.canvasHints.clickAnatomyHint
            : copy.canvasHints.zoomPanHint}
        </div>
      </div>
    </div>
  );
};
