import React from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Crosshair,
  RotateCcw,
  RotateCw,
  Ruler,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  AnatomyPartId,
  DivisionsOption,
  LabModule,
  Language,
  Module3Tab,
  PitchOption,
  SpecimenId,
} from '../types/metrology';
import { ANATOMY_ORDER, SPECIMENS, TRANSLATIONS } from '../data/translations';
import { formatMm, formatSignedMm, getDecimalsForLC, getLeastCount } from '../utils/metrologyMath';
import { ProgressiveSlider } from './ProgressiveSlider';

interface LeftControlDockProps {
  lang: Language;
  activeModule: LabModule;
  pitch: PitchOption;
  divisions: DivisionsOption;
  targetGapMm: number;
  zeroErrorSteps: number;
  showAnatomyLabels: boolean;
  selectedAnatomy: AnatomyPartId;
  specimenId: SpecimenId;
  specimenDiameterMm: number;
  module3Tab: Module3Tab;
  quizMode: boolean;
  quizViewStage: 'zero' | 'object';
  propMeasuredMm: number;
  propUncertaintyMm: number;
  onChangePitch: (p: PitchOption) => void;
  onChangeDivisions: (d: DivisionsOption) => void;
  onStepRotation: (turns: 1 | -1) => void;
  onChangeGap: (gapMm: number) => void;
  onToggleAnatomyLabels: () => void;
  onSelectAnatomy: (id: AnatomyPartId) => void;
  onSelectSpecimen: (id: SpecimenId) => void;
  onChangeSpecimenDiameter: (dMm: number) => void;
  onClampRatchet: () => void;
  onOpenSpindle: () => void;
  onChangeModule3Tab: (tab: Module3Tab) => void;
  onCloseSpindleCompletely: () => void;
  onChangeZeroErrorSteps: (steps: number) => void;
  onToggleQuizMode: () => void;
  onNewQuizChallenge: () => void;
  onSetQuizViewStage: (stage: 'zero' | 'object') => void;
  onChangePropMeasured: (d: number) => void;
  onChangePropUncertainty: (dd: number) => void;
}

export const LeftControlDock: React.FC<LeftControlDockProps> = ({
  lang,
  activeModule,
  pitch,
  divisions,
  targetGapMm,
  zeroErrorSteps,
  showAnatomyLabels,
  selectedAnatomy,
  specimenId,
  specimenDiameterMm,
  module3Tab,
  quizMode,
  quizViewStage,
  propMeasuredMm,
  propUncertaintyMm,
  onChangePitch,
  onChangeDivisions,
  onStepRotation,
  onChangeGap,
  onToggleAnatomyLabels,
  onSelectAnatomy,
  onSelectSpecimen,
  onChangeSpecimenDiameter,
  onClampRatchet,
  onOpenSpindle,
  onChangeModule3Tab,
  onCloseSpindleCompletely,
  onChangeZeroErrorSteps,
  onToggleQuizMode,
  onNewQuizChallenge,
  onSetQuizViewStage,
  onChangePropMeasured,
  onChangePropUncertainty,
}) => {
  const copy = TRANSLATIONS[lang];
  const lc = getLeastCount(pitch, divisions);
  const dec = getDecimalsForLC(lc);
  const zeroErrMm = Number((zeroErrorSteps * lc).toFixed(4));
  const maxErrSteps = Math.round(0.15 / lc);

  const specimenList: SpecimenId[] = [
    'copperWire',
    'metallicCoin',
    'glassSlide',
    'leadShot',
    'custom',
  ];

  return (
    <aside className="w-full lg:w-[295px] xl:w-[310px] shrink-0 flex flex-col gap-2.5 lg:h-full lg:overflow-y-auto lg:pr-0.5 studio-scroll">
      {/* ================================================================ */}
      {/* MODULE 1 CONTROLS: Anatomy, Pitch & Least Count                  */}
      {/* ================================================================ */}
      {activeModule === 1 && (
        <>
          <section className="bg-white/95 border border-sky-200 rounded-2xl shadow-sm p-4 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
              <SlidersHorizontal className="w-4 h-4 text-sky-600 shrink-0" />
              <span>{copy.controls.instrumentConfig}</span>
            </div>

            {/* Pitch Selector */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-700">{copy.controls.pitchLabel}</div>
              <div className="grid grid-cols-2 gap-2">
                {([1.0, 0.5] as PitchOption[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onChangePitch(p)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border text-left ${
                      pitch === p
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-sky-50/70 text-slate-800 border-sky-200 hover:bg-sky-100/70'
                    }`}
                  >
                    <div className="font-mono tabular-nums text-sm">{p.toFixed(1)} mm</div>
                    <div
                      className={`text-[10.5px] font-medium mt-0.5 truncate ${
                        pitch === p ? 'text-emerald-100' : 'text-slate-500'
                      }`}
                    >
                      {p === 1.0 ? copy.controls.pitchNote10 : copy.controls.pitchNote05}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Divisions Selector */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-700">
                {copy.controls.divisionsLabel}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {([100, 50] as DivisionsOption[]).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onChangeDivisions(n)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border font-mono tabular-nums ${
                      divisions === n
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-sky-50/70 text-slate-800 border-sky-200 hover:bg-sky-100/70'
                    }`}
                  >
                    {n} {copy.controls.divisionsUnit}
                  </button>
                ))}
              </div>
            </div>

            {/* Derived LC summary line */}
            <div className="flex items-center justify-between pt-2.5 border-t border-sky-100">
              <span className="text-xs font-semibold text-slate-700">
                {copy.controls.leastCountDerived}
              </span>
              <span className="font-mono tabular-nums text-sm font-extrabold text-sky-700">
                {formatMm(lc, dec)} mm
              </span>
            </div>
          </section>

          {/* Thimble Rotation & Pitch Visualizer */}
          <section className="bg-white/95 border border-sky-200 rounded-2xl shadow-sm p-4 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
              <RotateCw className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{copy.controls.rotationControls}</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onStepRotation(-1)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-slate-900 border border-sky-200 text-xs font-bold transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                <span className="truncate">{copy.controls.minusOneTurn}</span>
              </button>
              <button
                type="button"
                onClick={() => onStepRotation(1)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-600 text-xs font-bold transition-colors shadow-xs"
              >
                <RotateCw className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{copy.controls.plusOneTurn}</span>
              </button>
            </div>

            <ProgressiveSlider
              id="m1-spindle-pos"
              label={copy.controls.spindlePosition}
              value={targetGapMm}
              min={0}
              max={12}
              step={lc}
              displayValue={formatMm(targetGapMm, dec)}
              unit="mm"
              minLabel="0.00 mm"
              maxLabel="12.00 mm"
              onChange={onChangeGap}
            />
          </section>

          {/* Anatomy Pins & 6 Core Parts Explorer */}
          <section className="bg-white/95 border border-sky-200 rounded-2xl shadow-sm p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-950">
                {copy.controls.anatomyExplorer}
              </span>
              <button
                type="button"
                onClick={onToggleAnatomyLabels}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap ${
                  showAnatomyLabels
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                {copy.controls.showAnatomyLabels}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {ANATOMY_ORDER.map((id, idx) => {
                const active = selectedAnatomy === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectAnatomy(id)}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold transition-all border text-left ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-sky-50/60 text-slate-800 border-sky-100 hover:border-sky-300 hover:bg-sky-50'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-[11px] font-bold shrink-0 ${
                        active ? 'bg-white text-emerald-700' : 'bg-sky-200/70 text-sky-900'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="truncate">{copy.anatomy[id].shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* ================================================================ */}
      {/* MODULE 2 CONTROLS: Specimen Placement & Smart Ratchet Clamping   */}
      {/* ================================================================ */}
      {activeModule === 2 && (
        <>
          <section className="bg-white/95 border border-sky-200 rounded-2xl shadow-sm p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
              <Ruler className="w-4 h-4 text-sky-600 shrink-0" />
              <span>{copy.controls.specimenSelection}</span>
            </div>

            <div className="space-y-1.5">
              {specimenList.map((id) => {
                const active = specimenId === id;
                const meta = copy.specimens[id];
                const defaultD = SPECIMENS[id].defaultDiameterMm;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectSpecimen(id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-all ${
                      active
                        ? 'bg-emerald-50 border-emerald-500 text-slate-950 shadow-xs'
                        : 'bg-sky-50/40 border-sky-100 text-slate-800 hover:bg-sky-50 hover:border-sky-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{meta.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{meta.subtitle}</div>
                    </div>
                    {id !== 'custom' && (
                      <span
                        className={`font-mono tabular-nums text-xs font-bold shrink-0 ${
                          active ? 'text-emerald-700' : 'text-slate-600'
                        }`}
                      >
                        {defaultD.toFixed(2)} mm
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-white/95 border border-sky-200 rounded-2xl shadow-sm p-4 space-y-4">
            <ProgressiveSlider
              id="m2-specimen-diameter"
              label={copy.controls.customThickness}
              value={specimenDiameterMm}
              min={0.05}
              max={12.0}
              step={lc}
              displayValue={formatMm(specimenDiameterMm, dec)}
              unit="mm"
              minLabel="0.05 mm"
              maxLabel="12.00 mm"
              onChange={onChangeSpecimenDiameter}
            />

            <div className="grid grid-cols-1 gap-2 pt-1">
              <button
                type="button"
                onClick={onClampRatchet}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{copy.controls.clampRatchet}</span>
              </button>

              <button
                type="button"
                onClick={onOpenSpindle}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-slate-800 border border-sky-200 font-semibold text-xs transition-colors"
              >
                <span>{copy.controls.openSpindle}</span>
              </button>
            </div>

            <div className="pt-2 border-t border-sky-100">
              <ProgressiveSlider
                id="m2-spindle-manual"
                label={copy.controls.spindlePosition}
                value={targetGapMm}
                min={specimenDiameterMm}
                max={12.0}
                step={lc}
                displayValue={formatMm(targetGapMm, dec)}
                unit="mm"
                minLabel={`${formatMm(specimenDiameterMm, 2)} mm`}
                maxLabel="12.00 mm"
                onChange={onChangeGap}
              />
            </div>

            {/* Compact LC Quick Selector */}
            <div className="pt-2 border-t border-sky-100 flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-600">
                P={pitch.toFixed(1)} · N={divisions} ·{' '}
                <strong className="font-mono text-sky-700">LC={formatMm(lc, dec)}</strong>
              </span>
              <button
                type="button"
                onClick={() => onChangePitch(pitch === 1.0 ? 0.5 : 1.0)}
                className="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 font-semibold text-[11px] whitespace-nowrap"
              >
                {pitch === 1.0 ? '0.5 mm' : '1.0 mm'}
              </button>
            </div>
          </section>
        </>
      )}

      {/* ================================================================ */}
      {/* MODULE 3 CONTROLS: Zero Error, Quiz & Percentage Error           */}
      {/* ================================================================ */}
      {activeModule === 3 && (
        <>
          {/* Workbench Switcher: Tab A vs Tab B */}
          <section className="bg-white/95 border border-sky-200 rounded-2xl shadow-sm p-2">
            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={() => onChangeModule3Tab('zeroError')}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left flex items-center gap-2 ${
                  module3Tab === 'zeroError'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-sky-50/60 text-slate-800 hover:bg-sky-100/70'
                }`}
              >
                <Crosshair className="w-4 h-4 shrink-0" />
                <span className="truncate">{copy.controls.zeroErrorWorkbench}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeModule3Tab('percentError')}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left flex items-center gap-2 ${
                  module3Tab === 'percentError'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-sky-50/60 text-slate-800 hover:bg-sky-100/70'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4 shrink-0" />
                <span className="truncate">{copy.controls.percentErrorWorkbench}</span>
              </button>
            </div>
          </section>

          {/* TAB A: Zero Error Calibration & Self-Test Quiz */}
          {module3Tab === 'zeroError' && (
            <>
              {/* Self-Test Quiz Launcher Card */}
              <section className="bg-white/95 border border-sky-200 rounded-2xl shadow-sm p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
                    <ClipboardCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{copy.controls.quizModeTitle}</span>
                  </div>
                </div>

                {!quizMode ? (
                  <button
                    type="button"
                    onClick={onToggleQuizMode}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>{copy.controls.startQuiz}</span>
                  </button>
                ) : (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 gap-2">
                      <button
                        type="button"
                        onClick={() => onSetQuizViewStage('zero')}
                        className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all text-left ${
                          quizViewStage === 'zero'
                            ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                            : 'bg-sky-50 text-slate-800 border-sky-200 hover:bg-sky-100'
                        }`}
                      >
                        {copy.controls.inspectZeroError}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetQuizViewStage('object')}
                        className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all text-left ${
                          quizViewStage === 'object'
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                            : 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        {copy.controls.measureMysteryObject}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={onNewQuizChallenge}
                        className="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs font-bold transition-colors"
                      >
                        {copy.controls.newChallenge}
                      </button>
                      <button
                        type="button"
                        onClick={onToggleQuizMode}
                        className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors"
                      >
                        {copy.controls.exitQuiz}
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* Standard Zero Error Calibration Controls (hidden during Quiz so zero error stays mystery) */}
              {!quizMode && (
                <section className="bg-white/95 border border-sky-200 rounded-2xl shadow-sm p-4 space-y-4">
                  <button
                    type="button"
                    onClick={onCloseSpindleCompletely}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors"
                  >
                    <Crosshair className="w-4 h-4 shrink-0" />
                    <span>{copy.controls.closeSpindleCompletely}</span>
                  </button>

                  <ProgressiveSlider
                    id="m3-zero-error-slider"
                    label={copy.controls.zeroErrorSlider}
                    value={zeroErrorSteps}
                    min={-maxErrSteps}
                    max={maxErrSteps}
                    step={1}
                    displayValue={formatSignedMm(zeroErrMm, dec)}
                    unit="mm"
                    minLabel="-0.15 mm"
                    maxLabel="+0.15 mm"
                    onChange={(v) => onChangeZeroErrorSteps(Math.round(v))}
                  />

                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-700">
                      {copy.controls.zeroErrorPresets}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onChangeZeroErrorSteps(0)}
                        className={`px-2 py-2 rounded-xl text-[11px] font-bold border transition-colors ${
                          zeroErrorSteps === 0
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-sky-50/70 text-slate-800 border-sky-200 hover:bg-sky-100'
                        }`}
                      >
                        {copy.controls.presetNone}
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeZeroErrorSteps(Math.round(0.04 / lc))}
                        className={`px-2 py-2 rounded-xl text-[11px] font-bold border transition-colors ${
                          zeroErrorSteps === Math.round(0.04 / lc)
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-rose-50/70 text-rose-800 border-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        {copy.controls.presetPositive}
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeZeroErrorSteps(-Math.round(0.03 / lc))}
                        className={`px-2 py-2 rounded-xl text-[11px] font-bold border transition-colors ${
                          zeroErrorSteps === -Math.round(0.03 / lc)
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-amber-50/70 text-amber-900 border-amber-200 hover:bg-amber-100'
                        }`}
                      >
                        {copy.controls.presetNegative}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-sky-100">
                    <ProgressiveSlider
                      id="m3-spindle-test-pos"
                      label={copy.controls.spindlePosition}
                      value={targetGapMm}
                      min={0}
                      max={8}
                      step={lc}
                      displayValue={formatMm(targetGapMm, dec)}
                      unit="mm"
                      minLabel="0.00 mm (d=0)"
                      maxLabel="8.00 mm"
                      onChange={onChangeGap}
                    />
                  </div>
                </section>
              )}
            </>
          )}

          {/* TAB B: Percentage Error Propagation Sliders */}
          {module3Tab === 'percentError' && (
            <section className="bg-white/95 border border-sky-200 rounded-2xl shadow-sm p-4 space-y-5">
              <ProgressiveSlider
                id="m3-prop-measured"
                label={copy.controls.measuredValueLabel}
                value={propMeasuredMm}
                min={0.2}
                max={10.0}
                step={0.05}
                displayValue={propMeasuredMm.toFixed(2)}
                unit="mm"
                minLabel="0.20 mm"
                maxLabel="10.00 mm"
                onChange={onChangePropMeasured}
              />

              <ProgressiveSlider
                id="m3-prop-uncertainty"
                label={copy.controls.uncertaintyLabel}
                value={propUncertaintyMm}
                min={0.005}
                max={0.1}
                step={0.005}
                displayValue={`±${propUncertaintyMm.toFixed(3)}`}
                unit="mm"
                minLabel="±0.005 mm"
                maxLabel="±0.100 mm"
                onChange={onChangePropUncertainty}
              />

              <div className="space-y-2 pt-2 border-t border-sky-100">
                <div className="text-xs font-semibold text-slate-700">
                  {copy.controls.quickComparePresets}
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {[
                    { label: copy.controls.thinWirePreset, d: 0.5, dd: 0.01 },
                    { label: copy.controls.mediumCoinPreset, d: 2.0, dd: 0.01 },
                    { label: copy.controls.thickRodPreset, d: 5.0, dd: 0.01 },
                  ].map((p) => {
                    const active = Math.abs(propMeasuredMm - p.d) < 0.01;
                    return (
                      <button
                        key={p.d}
                        type="button"
                        onClick={() => {
                          onChangePropMeasured(p.d);
                          onChangePropUncertainty(p.dd);
                        }}
                        className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-sky-50/70 text-slate-800 border-sky-200 hover:bg-sky-100'
                        }`}
                      >
                        <span>{p.label}</span>
                        <span className="font-mono tabular-nums">
                          {((p.dd / p.d) * 100).toFixed(2)}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </aside>
  );
};
