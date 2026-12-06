export type Language = 'bn' | 'en';

export type LabModule = 1 | 2 | 3;

export type Module3Tab = 'zeroError' | 'percentError';

export type PitchOption = 1.0 | 0.5;

export type DivisionsOption = 100 | 50;

export type SpecimenId = 'copperWire' | 'metallicCoin' | 'glassSlide' | 'leadShot' | 'custom';

export type AnatomyPartId =
  | 'uFrame'
  | 'anvil'
  | 'spindle'
  | 'sleeve'
  | 'thimble'
  | 'ratchet';

export interface SpecimenSpec {
  id: SpecimenId;
  defaultDiameterMm: number;
  isCircularCrossSection: boolean;
  shape: 'wire' | 'coin' | 'slide' | 'sphere';
}

export interface MetrologyReading {
  pitch: PitchOption;
  divisions: DivisionsOption;
  leastCount: number; // mm
  trueGapMm: number; // actual physical jaw gap (mm)
  zeroErrorMm: number; // mechanical zero error e (mm), signed
  zeroErrorSteps: number; // integer steps of LC
  scaleReadingMm: number; // apparent reading on sleeve+thimble = trueGapMm + zeroErrorMm
  linearScaleL: number; // last visible linear scale mark (mm)
  circularDivC: number; // circular scale mark aligned with datum line (0 .. N-1)
  circularReadingMm: number; // C * LC
  apparentDiameterMm: number; // L + C * LC
  correctedDiameterMm: number; // apparent - e
  crossSectionAreaMm2: number; // pi * (d/2)^2
  crossSectionAreaM2: number; // in m^2
  isNegativeUnderZero: boolean; // true when jaws closed & e < 0
}

export interface QuizChallenge {
  specimenId: Exclude<SpecimenId, 'custom'>;
  trueDiameterMm: number;
  zeroErrorSteps: number; // e.g., -6 to +6
  zeroErrorMm: number;
  expectedL: number;
  expectedC: number;
  expectedApparentMm: number;
  expectedCorrectedMm: number;
}

export interface QuizEvaluation {
  lCorrect: boolean;
  cCorrect: boolean;
  eCorrect: boolean;
  dCorrect: boolean;
  allCorrect: boolean;
  score: number; // 0 to 4
}

export interface ErrorPropagationMetrics {
  measuredMm: number;
  uncertaintyMm: number;
  relativeError: number;
  percentDiameter: number;
  percentArea: number;
  percentVolume: number;
  areaMm2: number;
  areaUncertaintyMm2: number;
  volumeMm3: number;
  volumeUncertaintyMm3: number;
}
