import {
  DivisionsOption,
  ErrorPropagationMetrics,
  MetrologyReading,
  PitchOption,
  QuizChallenge,
  QuizEvaluation,
  SpecimenId,
} from '../types/metrology';

export function getLeastCount(pitch: PitchOption, divisions: DivisionsOption): number {
  return Number((pitch / divisions).toFixed(4));
}

export function getDecimalsForLC(lc: number): number {
  if (lc < 0.01) return 3;
  return 2;
}

export function formatMm(value: number, decimals = 2): string {
  const safe = Math.abs(value) < 1e-9 ? 0 : value;
  return safe.toFixed(decimals);
}

export function formatSignedMm(value: number, decimals = 2): string {
  const safe = Math.abs(value) < 1e-9 ? 0 : value;
  if (safe > 0) return `+${safe.toFixed(decimals)}`;
  if (safe < 0) return safe.toFixed(decimals);
  return `0.${'0'.repeat(decimals)}`;
}

/**
 * Computes exact, consistent micrometer screw gauge telemetry from physical state.
 * - scaleReadingMm = trueGapMm + zeroErrorMm
 * - Positive zero error (+e): circular 0 lies below datum line when d=0; k-th mark aligns.
 * - Negative zero error (-e): circular 0 lies above datum line when d=0; (N-k)-th mark aligns.
 */
export function computeReading(
  pitch: PitchOption,
  divisions: DivisionsOption,
  trueGapMm: number,
  zeroErrorSteps: number
): MetrologyReading {
  const leastCount = getLeastCount(pitch, divisions);
  const zeroErrorMm = Number((zeroErrorSteps * leastCount).toFixed(4));

  // Scale reading indicated by the bevel edge & circular drum
  const rawScaleMm = trueGapMm + zeroErrorMm;
  const totalSteps = Math.round(rawScaleMm / leastCount);
  const scaleReadingMm = Number((totalSteps * leastCount).toFixed(4));

  const isNegativeUnderZero = totalSteps < 0;

  let linearScaleL: number;
  let circularDivC: number;

  if (totalSteps >= 0) {
    const fullPitches = Math.floor(totalSteps / divisions);
    linearScaleL = Number((fullPitches * pitch).toFixed(4));
    circularDivC = totalSteps - fullPitches * divisions;
  } else {
    linearScaleL = 0;
    circularDivC = ((totalSteps % divisions) + divisions) % divisions;
  }

  const circularReadingMm = Number((circularDivC * leastCount).toFixed(4));
  const apparentDiameterMm = isNegativeUnderZero
    ? Number((totalSteps * leastCount).toFixed(4))
    : Number((linearScaleL + circularReadingMm).toFixed(4));

  const correctedDiameterMm = Math.max(
    0,
    Number((apparentDiameterMm - zeroErrorMm).toFixed(4))
  );

  const radius = correctedDiameterMm / 2;
  const crossSectionAreaMm2 = Math.PI * radius * radius;
  const crossSectionAreaM2 = crossSectionAreaMm2 * 1e-6;

  return {
    pitch,
    divisions,
    leastCount,
    trueGapMm: Math.max(0, Number(trueGapMm.toFixed(4))),
    zeroErrorMm,
    zeroErrorSteps,
    scaleReadingMm,
    linearScaleL,
    circularDivC,
    circularReadingMm,
    apparentDiameterMm,
    correctedDiameterMm,
    crossSectionAreaMm2,
    crossSectionAreaM2,
    isNegativeUnderZero,
  };
}

export function generateQuizChallenge(
  pitch: PitchOption,
  divisions: DivisionsOption
): QuizChallenge {
  const lc = getLeastCount(pitch, divisions);
  const specimens: Exclude<SpecimenId, 'custom'>[] = [
    'copperWire',
    'metallicCoin',
    'glassSlide',
    'leadShot',
  ];
  const specimenId = specimens[Math.floor(Math.random() * specimens.length)];

  // Choose non-zero or zero error steps in [-7, +7] (weighted to include positive & negative often)
  const possibleErrors = [-6, -5, -4, -3, -2, 0, 2, 3, 4, 5, 6];
  const zeroErrorSteps =
    possibleErrors[Math.floor(Math.random() * possibleErrors.length)];
  const zeroErrorMm = Number((zeroErrorSteps * lc).toFixed(4));

  // Generate realistic diameter steps between 1.15 mm and 4.85 mm, quantized to LC
  const minSteps = Math.ceil(1.15 / lc);
  const maxSteps = Math.floor(4.85 / lc);
  const trueSteps =
    minSteps + Math.floor(Math.random() * (maxSteps - minSteps + 1));
  const trueDiameterMm = Number((trueSteps * lc).toFixed(4));

  const reading = computeReading(pitch, divisions, trueDiameterMm, zeroErrorSteps);

  return {
    specimenId,
    trueDiameterMm,
    zeroErrorSteps,
    zeroErrorMm,
    expectedL: reading.linearScaleL,
    expectedC: reading.circularDivC,
    expectedApparentMm: reading.apparentDiameterMm,
    expectedCorrectedMm: reading.correctedDiameterMm,
  };
}

export function evaluateQuizInputs(
  challenge: QuizChallenge,
  inputL: string,
  inputC: string,
  inputE: string,
  inputD: string,
  lc: number
): QuizEvaluation {
  const parseNum = (s: string) => {
    const cleaned = s.trim().replace(',', '.');
    if (cleaned === '') return NaN;
    return Number(cleaned);
  };

  const valL = parseNum(inputL);
  const valC = parseNum(inputC);
  const valE = parseNum(inputE);
  const valD = parseNum(inputD);

  const tol = Math.max(lc * 0.6, 0.006);

  const lCorrect = !Number.isNaN(valL) && Math.abs(valL - challenge.expectedL) <= 0.015;
  const cCorrect = !Number.isNaN(valC) && Math.abs(valC - challenge.expectedC) <= 0.5;
  const eCorrect = !Number.isNaN(valE) && Math.abs(valE - challenge.zeroErrorMm) <= tol;
  const dCorrect =
    !Number.isNaN(valD) && Math.abs(valD - challenge.expectedCorrectedMm) <= tol;

  const score = [lCorrect, cCorrect, eCorrect, dCorrect].filter(Boolean).length;
  return {
    lCorrect,
    cCorrect,
    eCorrect,
    dCorrect,
    allCorrect: score === 4,
    score,
  };
}

export function computeErrorPropagation(
  measuredMm: number,
  uncertaintyMm: number
): ErrorPropagationMetrics {
  const d = Math.max(0.05, measuredMm);
  const dd = Math.max(0.001, uncertaintyMm);
  const relativeError = dd / d;
  const percentDiameter = relativeError * 100;
  const percentArea = 2 * percentDiameter;
  const percentVolume = 3 * percentDiameter;

  const r = d / 2;
  const areaMm2 = Math.PI * r * r;
  const areaUncertaintyMm2 = areaMm2 * (2 * relativeError);

  const volumeMm3 = (4 / 3) * Math.PI * r * r * r;
  const volumeUncertaintyMm3 = volumeMm3 * (3 * relativeError);

  return {
    measuredMm: d,
    uncertaintyMm: dd,
    relativeError,
    percentDiameter,
    percentArea,
    percentVolume,
    areaMm2,
    areaUncertaintyMm2,
    volumeMm3,
    volumeUncertaintyMm3,
  };
}

// Synthesized crisp metallic ratchet click using Web Audio API (zero external audio files)
let audioCtx: AudioContext | null = null;

export function playRatchetClickSound(clicks = 3): void {
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    const now = audioCtx.currentTime;
    for (let i = 0; i < clicks; i++) {
      const start = now + i * 0.085;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1650 + i * 90, start);
      osc.frequency.exponentialRampToValueAtTime(420, start + 0.032);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800, start);
      filter.Q.setValueAtTime(2.5, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.038);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(start);
      osc.stop(start + 0.042);
    }
  } catch {
    // Audio playback silently skipped if blocked by browser autoplay policy
  }
}
