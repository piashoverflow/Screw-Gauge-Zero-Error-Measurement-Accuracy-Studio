import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Info,
  XCircle,
} from 'lucide-react';
import {
  AnatomyPartId,
  ErrorPropagationMetrics,
  LabModule,
  Language,
  MetrologyReading,
  Module3Tab,
  QuizChallenge,
  QuizEvaluation,
  SpecimenId,
} from '../types/metrology';
import { ANATOMY_ORDER, SPECIMENS, TRANSLATIONS } from '../data/translations';
import { formatMm, formatSignedMm, getDecimalsForLC } from '../utils/metrologyMath';

interface RightTelemetryPanelProps {
  lang: Language;
  activeModule: LabModule;
  reading: MetrologyReading;
  selectedAnatomy: AnatomyPartId;
  specimenId: SpecimenId;
  specimenDiameterMm: number;
  isClamped: boolean;
  module3Tab: Module3Tab;
  quizMode: boolean;
  quizChallenge: QuizChallenge;
  quizInputs: { L: string; C: string; e: string; d: string };
  quizEvaluation: QuizEvaluation | null;
  quizRevealed: boolean;
  propMetrics: ErrorPropagationMetrics;
  onChangeQuizInput: (field: 'L' | 'C' | 'e' | 'd', val: string) => void;
  onCheckQuiz: () => void;
  onRevealQuiz: () => void;
}

export const RightTelemetryPanel: React.FC<RightTelemetryPanelProps> = ({
  lang,
  activeModule,
  reading,
  selectedAnatomy,
  specimenId,
  specimenDiameterMm,
  isClamped,
  module3Tab,
  quizMode,
  quizChallenge,
  quizInputs,
  quizEvaluation,
  quizRevealed,
  propMetrics,
  onChangeQuizInput,
  onCheckQuiz,
  onRevealQuiz,
}) => {
  const copy = TRANSLATIONS[lang];
  const dec = getDecimalsForLC(reading.leastCount);
  const rotations = reading.trueGapMm / reading.pitch;
  const partIndex = ANATOMY_ORDER.indexOf(selectedAnatomy) + 1;
  const specMeta = SPECIMENS[specimenId];

  const renderLiveBreakdown = (showArea: boolean) => {
    const correctedCm = reading.correctedDiameterMm / 10;
    const linearCm = reading.linearScaleL / 10;

    return (
      <section className="bg-white/95 border border-sky-200 rounded-2xl shadow-sm p-4 space-y-3">
        <div className="text-sm font-bold text-slate-950">{copy.telemetry.liveReadingTitle}</div>

        {/* Step-by-step rows */}
        <div className="divide-y divide-sky-100 text-xs">
          {/* Linear Scale L */}
          <div className="py-2 flex items-baseline justify-between gap-2">
            <div>
              <div className="font-semibold text-sky-800">{copy.telemetry.linearScaleL}</div>
              <div className="text-[11px] font-mono text-slate-500">
                {copy.telemetry.inCm}: {formatMm(linearCm, dec + 1)} cm
              </div>
            </div>
            <div className="font-mono tabular-nums text-base font-bold text-sky-700">
              {formatMm(reading.linearScaleL, dec)} <span className="text-[11px]">mm</span>
            </div>
          </div>

          {/* Circular Scale C */}
          <div className="py-2 flex items-baseline justify-between gap-2">
            <div className="font-semibold text-emerald-800">{copy.telemetry.circularDivC}</div>
            <div className="font-mono tabular-nums text-base font-bold text-emerald-700">
              {reading.circularDivC}
            </div>
          </div>

          {/* Circular Reading C x LC */}
          <div className="py-2 flex items-baseline justify-between gap-2">
            <div>
              <div className="font-semibold text-slate-700">{copy.telemetry.circularReading}</div>
              <div className="text-[11px] font-mono text-slate-500">
                {reading.circularDivC} × {formatMm(reading.leastCount, dec)} mm
              </div>
            </div>
            <div className="font-mono tabular-nums text-sm font-bold text-slate-900">
              {formatMm(reading.circularReadingMm, dec)} <span className="text-[11px]">mm</span>
            </div>
          </div>

          {/* Apparent Reading */}
          <div className="py-2 flex items-baseline justify-between gap-2">
            <div className="font-semibold text-slate-700">{copy.telemetry.apparentDiameter}</div>
            <div className="font-mono tabular-nums text-sm font-bold text-slate-900">
              {formatMm(reading.apparentDiameterMm, dec)} <span className="text-[11px]">mm</span>
            </div>
          </div>

          {/* Mechanical Zero Error e */}
          <div className="py-2 flex items-baseline justify-between gap-2">
            <div className="font-semibold text-slate-700">{copy.telemetry.zeroErrorE}</div>
            <div
              className={`font-mono tabular-nums text-sm font-bold ${
                reading.zeroErrorSteps > 0
                  ? 'text-rose-600'
                  : reading.zeroErrorSteps < 0
                  ? 'text-amber-600'
                  : 'text-emerald-700'
              }`}
            >
              {formatSignedMm(reading.zeroErrorMm, dec)} <span className="text-[11px]">mm</span>
            </div>
          </div>
        </div>

        {/* Highlighted Final Corrected Diameter */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1">
          <div className="text-[11.5px] font-semibold text-emerald-900">
            {copy.telemetry.correctedDiameter}
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="font-mono tabular-nums text-2xl font-extrabold text-emerald-700">
              {formatMm(reading.correctedDiameterMm, dec)}
              <span className="text-xs font-semibold text-emerald-600 ml-1">mm</span>
            </div>
            <div className="font-mono tabular-nums text-xs font-semibold text-slate-600">
              {formatMm(correctedCm, dec + 1)} cm
            </div>
          </div>
          <div className="text-[11px] font-mono text-slate-600 pt-1 border-t border-emerald-200/70">
            d = {formatMm(reading.apparentDiameterMm, dec)} − ({formatSignedMm(reading.zeroErrorMm, dec)})
          </div>
        </div>

        {/* Cross-Sectional Area Card for Module 2 */}
        {showArea && (
          <div className="bg-sky-50/80 border border-sky-200 rounded-xl p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-bold text-sky-950">
                {copy.telemetry.crossSectionArea}
              </span>
              <span className="font-mono text-[11px] text-sky-700">A = π(d/2)²</span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <div className="font-mono tabular-nums text-xl font-extrabold text-sky-700">
                {reading.crossSectionAreaMm2.toFixed(3)}
                <span className="text-xs font-semibold text-sky-600 ml-1">mm²</span>
              </div>
              <div className="font-mono tabular-nums text-[11px] font-semibold text-slate-600">
                {reading.crossSectionAreaM2.toExponential(2)} m²
              </div>
            </div>
            <div className="text-[11px] font-mono text-slate-600">
              {copy.telemetry.radiusLabel} = {(reading.correctedDiameterMm / 2).toFixed(3)} mm
              {specMeta.isCircularCrossSection ? '' : ' · (Equivalent circular A)'}
            </div>
          </div>
        )}
      </section>
    );
  };

  return (
    <aside className="w-full lg:w-[290px] xl:w-[305px] shrink-0 flex flex-col gap-2.5 lg:h-full lg:overflow-y-auto lg:pr-0.5 studio-scroll">
      {/* ================================================================ */}
      {/* MODULE 1 TELEMETRY: Pitch, LC & Selected Anatomy Component       */}
      {/* ================================================================ */}
      {activeModule === 1 && (
        <>
          <section className="bg-white/95 border border-sky-200 rounded-2xl shadow-sm p-4 space-y-3">
            <div className="text-sm font-bold text-slate-950">
              {copy.telemetry.pitchAndLcTitle}
            </div>

            <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 text-center space-y-1">
              <div className="text-[11px] font-semibold text-slate-500">
                {copy.telemetry.formulaLabel}
              </div>
              <div className="font-mono text-sm font-bold text-slate-950">
                LC = Pitch / N = {reading.pitch.toFixed(1)} / {reading.divisions}
              </div>
              <div className="font-mono tabular-nums text-2xl font-extrabold text-emerald-700">
                {formatMm(reading.leastCount, dec)}{' '}
                <span className="text-xs font-semibold text-emerald-600">mm</span>
              </div>
              <div className="font-mono tabular-nums text-[11px] text-slate-500">
                = {(reading.leastCount / 10).toFixed(dec + 1)} cm
              </div>
            </div>

            <div className="divide-y divide-sky-100 text-xs">
              <div className="py-2 flex justify-between">
                <span className="text-slate-600 font-medium">{copy.telemetry.pitchRow}</span>
                <span className="font-mono tabular-nums font-bold text-slate-950">
                  {reading.pitch.toFixed(1)} mm
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600 font-medium">{copy.telemetry.divisionsRow}</span>
                <span className="font-mono tabular-nums font-bold text-slate-950">
                  {reading.divisions}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600 font-medium">{copy.telemetry.fullRotations}</span>
                <span className="font-mono tabular-nums font-bold text-sky-700">
                  {rotations.toFixed(2)} rev
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600 font-medium">{copy.telemetry.axialAdvance}</span>
                <span className="font-mono tabular-nums font-bold text-emerald-700">
                  {formatMm(reading.trueGapMm, dec)} mm
                </span>
              </div>
            </div>
          </section>

          {/* Selected Anatomy Component Card */}
          <section className="bg-white/95 border border-sky-200 rounded-2xl shadow-sm p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-700">
              <Compass className="w-4 h-4 shrink-0" />
              <span>{copy.telemetry.selectedComponent}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                {partIndex}
              </span>
              <h3 className="text-sm font-bold text-slate-950 leading-snug">
                {copy.anatomy[selectedAnatomy].name}
              </h3>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              {copy.anatomy[selectedAnatomy].description}
            </p>
          </section>
        </>
      )}

      {/* ================================================================ */}
      {/* MODULE 2 TELEMETRY: Step-by-Step Diameter & Cross-Section Area   */}
      {/* ================================================================ */}
      {activeModule === 2 && (
        <>
          {!isClamped && (
            <section className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-amber-950">
                  {copy.telemetry.clampNoticeTitle}
                </div>
                <p className="text-[11.5px] text-amber-900 leading-snug">
                  {copy.telemetry.clampNoticeBody}
                </p>
              </div>
            </section>
          )}
          {renderLiveBreakdown(true)}
          <div className="text-[11px] text-slate-500 px-1 font-mono tabular-nums">
            Target specimen: {copy.specimens[specimenId].name} ({formatMm(specimenDiameterMm, dec)} mm)
          </div>
        </>
      )}

      {/* ================================================================ */}
      {/* MODULE 3 TELEMETRY: Zero Error / Quiz / Error Propagation        */}
      {/* ================================================================ */}
      {activeModule === 3 && module3Tab === 'zeroError' && !quizMode && (
        <>
          {/* Zero Error Diagnostic Status Card */}
          <section className="bg-white/95 border border-sky-200 rounded-2xl shadow-sm p-4 space-y-2.5">
            <div className="text-sm font-bold text-slate-950">
              {copy.telemetry.zeroErrorStatusTitle}
            </div>

            {reading.zeroErrorSteps === 0 ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{copy.telemetry.zeroErrorNone}</span>
                </div>
                <div className="text-[11px] font-semibold text-emerald-700">
                  {copy.telemetry.zeroPositionAligned}
                </div>
                <p className="text-[11.5px] text-slate-700 leading-snug">
                  {copy.telemetry.zeroErrorRuleNone}
                </p>
              </div>
            ) : reading.zeroErrorSteps > 0 ? (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-rose-700">
                    {copy.telemetry.zeroErrorPositive}
                  </span>
                  <span className="font-mono tabular-nums text-sm font-extrabold text-rose-700">
                    {formatSignedMm(reading.zeroErrorMm, dec)} mm
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-rose-600">
                  {copy.telemetry.zeroPositionBelow} · k = {reading.zeroErrorSteps}
                </div>
                <p className="text-[11.5px] text-slate-700 leading-snug">
                  {copy.telemetry.zeroErrorRulePos}
                </p>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-800">
                    {copy.telemetry.zeroErrorNegative}
                  </span>
                  <span className="font-mono tabular-nums text-sm font-extrabold text-amber-800">
                    {formatSignedMm(reading.zeroErrorMm, dec)} mm
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-amber-700">
                  {copy.telemetry.zeroPositionAbove} · k ={' '}
                  {reading.divisions + reading.zeroErrorSteps}
                </div>
                <p className="text-[11.5px] text-slate-700 leading-snug">
                  {copy.telemetry.zeroErrorRuleNeg}
                </p>
              </div>
            )}
          </section>

          {renderLiveBreakdown(false)}
        </>
      )}

      {/* MODULE 3 TAB A — INTERACTIVE SELF-TEST QUIZ INPUTS */}
      {activeModule === 3 && module3Tab === 'zeroError' && quizMode && (
        <section className="bg-white/95 border border-sky-200 rounded-2xl shadow-sm p-4 space-y-3.5">
          <div className="text-sm font-bold text-slate-950">{copy.telemetry.quizCardTitle}</div>
          <p className="text-xs text-slate-600 leading-relaxed">{copy.telemetry.quizInstructions}</p>

          <div className="text-[11px] font-mono bg-sky-50 border border-sky-200 rounded-lg px-3 py-1.5 text-sky-900">
            Pitch = {reading.pitch.toFixed(1)} mm · N = {reading.divisions} · LC ={' '}
            {formatMm(reading.leastCount, dec)} mm
          </div>

          <div className="space-y-2.5">
            {[
              {
                key: 'e' as const,
                label: copy.telemetry.inputE,
                placeholder: 'e.g. +0.04 or -0.03',
                correct: quizEvaluation?.eCorrect,
                expected: `${formatSignedMm(quizChallenge.zeroErrorMm, dec)} mm`,
              },
              {
                key: 'L' as const,
                label: copy.telemetry.inputL,
                placeholder: 'e.g. 2.0',
                correct: quizEvaluation?.lCorrect,
                expected: `${formatMm(quizChallenge.expectedL, dec)} mm`,
              },
              {
                key: 'C' as const,
                label: copy.telemetry.inputC,
                placeholder: 'e.g. 34',
                correct: quizEvaluation?.cCorrect,
                expected: String(quizChallenge.expectedC),
              },
              {
                key: 'd' as const,
                label: copy.telemetry.inputD,
                placeholder: 'e.g. 2.30',
                correct: quizEvaluation?.dCorrect,
                expected: `${formatMm(quizChallenge.expectedCorrectedMm, dec)} mm`,
              },
            ].map((field) => {
              const showStatus = quizEvaluation !== null;
              return (
                <div key={field.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor={`quiz-${field.key}`}
                      className="font-semibold text-slate-800"
                    >
                      {field.label}
                    </label>
                    {showStatus &&
                      (field.correct ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" /> OK
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600">
                          <XCircle className="w-3.5 h-3.5" /> ✗
                        </span>
                      ))}
                  </div>
                  <input
                    id={`quiz-${field.key}`}
                    type="text"
                    inputMode="decimal"
                    value={quizInputs[field.key]}
                    onChange={(e) => onChangeQuizInput(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    className={`w-full px-3 py-2 rounded-xl border text-sm font-mono tabular-nums focus:outline-none focus:ring-2 transition-colors ${
                      showStatus
                        ? field.correct
                          ? 'border-emerald-400 bg-emerald-50/50 focus:ring-emerald-200'
                          : 'border-rose-400 bg-rose-50/50 focus:ring-rose-200'
                        : 'border-sky-200 bg-sky-50/30 focus:border-emerald-500 focus:ring-emerald-100'
                    }`}
                  />
                  {quizRevealed && (
                    <div className="text-[11px] font-mono text-sky-700">
                      {copy.telemetry.expectedValue}: <strong>{field.expected}</strong>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onCheckQuiz}
              className="px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
            >
              {copy.telemetry.checkAnswer}
            </button>
            <button
              type="button"
              onClick={onRevealQuiz}
              className="px-3 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs font-bold transition-colors"
            >
              {copy.telemetry.revealAnswer}
            </button>
          </div>

          {quizEvaluation && (
            <div
              className={`rounded-xl p-3 text-xs font-semibold border ${
                quizEvaluation.allCorrect
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <div className="font-mono font-bold mb-0.5">{quizEvaluation.score} / 4</div>
              <div>
                {quizEvaluation.allCorrect
                  ? copy.telemetry.quizSuccess
                  : copy.telemetry.quizPartial}
              </div>
            </div>
          )}
        </section>
      )}

      {/* MODULE 3 TAB B — PERCENTAGE ERROR PROPAGATION TELEMETRY */}
      {activeModule === 3 && module3Tab === 'percentError' && (
        <>
          <section className="bg-white/95 border border-sky-200 rounded-2xl shadow-sm p-4 space-y-3.5">
            <div className="text-sm font-bold text-slate-950">
              {copy.telemetry.propagationTitle}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="bg-sky-50 border border-sky-200 rounded-xl p-2.5">
                <div className="text-[11px] font-semibold text-slate-600">
                  {copy.telemetry.relativeErrorLabel}
                </div>
                <div className="font-mono tabular-nums text-base font-extrabold text-sky-800 mt-0.5">
                  {propMetrics.relativeError.toFixed(4)}
                </div>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5">
                <div className="text-[11px] font-semibold text-slate-600">
                  {copy.telemetry.absoluteBounds}
                </div>
                <div className="font-mono tabular-nums text-xs font-bold text-emerald-800 mt-1">
                  {propMetrics.measuredMm.toFixed(2)} ± {propMetrics.uncertaintyMm.toFixed(3)} mm
                </div>
              </div>
            </div>

            {/* 3 Dynamic Error Bars */}
            <div className="space-y-3 pt-1">
              {/* 1x Diameter */}
              <div className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-800">
                    {copy.telemetry.diameterErrorTitle}
                  </span>
                  <span className="font-mono tabular-nums font-extrabold text-sky-700">
                    {propMetrics.percentDiameter.toFixed(2)}%
                  </span>
                </div>
                <div className="h-2.5 w-full bg-sky-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-600 rounded-full transition-all duration-200"
                    style={{ width: `${Math.min(100, propMetrics.percentDiameter * 5)}%` }}
                  />
                </div>
              </div>

              {/* 2x Area */}
              <div className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-800">
                    {copy.telemetry.areaErrorTitle}
                  </span>
                  <span className="font-mono tabular-nums font-extrabold text-emerald-700">
                    {propMetrics.percentArea.toFixed(2)}%
                  </span>
                </div>
                <div className="h-2.5 w-full bg-emerald-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all duration-200"
                    style={{ width: `${Math.min(100, propMetrics.percentArea * 5)}%` }}
                  />
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500">
                  A = {propMetrics.areaMm2.toFixed(3)} ± {propMetrics.areaUncertaintyMm2.toFixed(3)} mm²
                </div>
              </div>

              {/* 3x Volume */}
              <div className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-800">
                    {copy.telemetry.volumeErrorTitle}
                  </span>
                  <span className="font-mono tabular-nums font-extrabold text-amber-700">
                    {propMetrics.percentVolume.toFixed(2)}%
                  </span>
                </div>
                <div className="h-2.5 w-full bg-amber-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all duration-200"
                    style={{ width: `${Math.min(100, propMetrics.percentVolume * 5)}%` }}
                  />
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500">
                  V = {propMetrics.volumeMm3.toFixed(2)} ± {propMetrics.volumeUncertaintyMm3.toFixed(2)} mm³
                </div>
              </div>
            </div>
          </section>

          {/* Accuracy Insight Box */}
          <section className="bg-sky-50/90 border border-sky-200 rounded-2xl p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-sky-950">
              <Info className="w-4 h-4 text-sky-600 shrink-0" />
              <span>{copy.telemetry.insightTitle}</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{copy.telemetry.insightBody}</p>
          </section>
        </>
      )}
    </aside>
  );
};
