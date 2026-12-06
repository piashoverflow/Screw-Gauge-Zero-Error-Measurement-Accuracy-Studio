import { useMemo, useState } from 'react';
import { Globe, RotateCcw } from 'lucide-react';
import {
  AnatomyPartId,
  DivisionsOption,
  LabModule,
  Language,
  Module3Tab,
  PitchOption,
  QuizEvaluation,
  SpecimenId,
} from './types/metrology';
import { SPECIMENS, TRANSLATIONS } from './data/translations';
import {
  computeErrorPropagation,
  computeReading,
  evaluateQuizInputs,
  generateQuizChallenge,
  getLeastCount,
  playRatchetClickSound,
} from './utils/metrologyMath';
import { ScrewGaugeCanvas } from './components/ScrewGaugeCanvas';
import { ErrorPropagationCanvas } from './components/ErrorPropagationCanvas';
import { LeftControlDock } from './components/LeftControlDock';
import { RightTelemetryPanel } from './components/RightTelemetryPanel';

export default function App() {
  const [lang, setLang] = useState<Language>('bn');
  const [activeModule, setActiveModule] = useState<LabModule>(1);

  // Instrument configuration
  const [pitch, setPitch] = useState<PitchOption>(1.0);
  const [divisions, setDivisions] = useState<DivisionsOption>(100);

  // Physical state per context
  const [targetGapMm, setTargetGapMm] = useState<number>(2.0);
  const [zeroErrorSteps, setZeroErrorSteps] = useState<number>(0);

  // Module 1 anatomy state
  const [showAnatomyLabels, setShowAnatomyLabels] = useState<boolean>(true);
  const [selectedAnatomy, setSelectedAnatomy] = useState<AnatomyPartId>('thimble');

  // Module 2 specimen state
  const [specimenId, setSpecimenId] = useState<SpecimenId>('copperWire');
  const [specimenDiameterMm, setSpecimenDiameterMm] = useState<number>(
    SPECIMENS.copperWire.defaultDiameterMm
  );

  // Module 3 workbench state
  const [module3Tab, setModule3Tab] = useState<Module3Tab>('zeroError');
  const [quizMode, setQuizMode] = useState<boolean>(false);
  const [quizViewStage, setQuizViewStage] = useState<'zero' | 'object'>('zero');
  const [quizChallenge, setQuizChallenge] = useState(() => generateQuizChallenge(1.0, 100));
  const [quizInputs, setQuizInputs] = useState({ L: '', C: '', e: '', d: '' });
  const [quizEvaluation, setQuizEvaluation] = useState<QuizEvaluation | null>(null);
  const [quizRevealed, setQuizRevealed] = useState<boolean>(false);

  // Module 3 Tab B: Percentage Error Propagation
  const [propMeasuredMm, setPropMeasuredMm] = useState<number>(1.42);
  const [propUncertaintyMm, setPropUncertaintyMm] = useState<number>(0.01);

  // Visual animation triggers
  const [ratchetTriggerCount, setRatchetTriggerCount] = useState<number>(0);
  const [pitchFlashTrigger, setPitchFlashTrigger] = useState<number>(0);

  const copy = TRANSLATIONS[lang];
  const lc = getLeastCount(pitch, divisions);

  // Determine effective physical gauge state shown on Canvas
  const effectiveZeroErrorSteps =
    activeModule === 3 && module3Tab === 'zeroError' && quizMode
      ? quizChallenge.zeroErrorSteps
      : activeModule === 1
      ? 0
      : zeroErrorSteps;

  const effectiveSpecimenActive =
    activeModule === 2 ||
    (activeModule === 3 && module3Tab === 'zeroError' && quizMode && quizViewStage === 'object');

  const effectiveSpecimenId: SpecimenId =
    activeModule === 3 && quizMode ? quizChallenge.specimenId : specimenId;

  const effectiveSpecimenDiameter =
    activeModule === 3 && quizMode ? quizChallenge.trueDiameterMm : specimenDiameterMm;

  const effectiveGapMm =
    activeModule === 3 && module3Tab === 'zeroError' && quizMode
      ? quizViewStage === 'zero'
        ? 0
        : quizChallenge.trueDiameterMm
      : targetGapMm;

  const reading = useMemo(
    () => computeReading(pitch, divisions, effectiveGapMm, effectiveZeroErrorSteps),
    [pitch, divisions, effectiveGapMm, effectiveZeroErrorSteps]
  );

  const propMetrics = useMemo(
    () => computeErrorPropagation(propMeasuredMm, propUncertaintyMm),
    [propMeasuredMm, propUncertaintyMm]
  );

  const isClamped =
    effectiveSpecimenActive && Math.abs(effectiveGapMm - effectiveSpecimenDiameter) <= lc * 0.6;

  // Module switching with smart pedagogical defaults
  const handleSwitchModule = (mod: LabModule) => {
    setActiveModule(mod);
    if (mod === 1) {
      setTargetGapMm(2.0);
    } else if (mod === 2) {
      // Place specimen and start slightly open so student can experience clamping OR clamp smoothly
      setTargetGapMm(Math.min(12, Number((specimenDiameterMm + 1.8).toFixed(2))));
    } else if (mod === 3) {
      setModule3Tab('zeroError');
      if (!quizMode) {
        setTargetGapMm(0);
        if (zeroErrorSteps === 0) {
          setZeroErrorSteps(4); // Immediately show +0.04 mm zero error for instant discovery
        }
      }
    }
  };

  const handleResetAll = () => {
    setPitch(1.0);
    setDivisions(100);
    setZeroErrorSteps(0);
    setShowAnatomyLabels(true);
    setSelectedAnatomy('thimble');
    setSpecimenId('copperWire');
    setSpecimenDiameterMm(SPECIMENS.copperWire.defaultDiameterMm);
    setQuizMode(false);
    setQuizInputs({ L: '', C: '', e: '', d: '' });
    setQuizEvaluation(null);
    setQuizRevealed(false);
    setPropMeasuredMm(1.42);
    setPropUncertaintyMm(0.01);

    if (activeModule === 1) {
      setTargetGapMm(2.0);
    } else if (activeModule === 2) {
      setTargetGapMm(SPECIMENS.copperWire.defaultDiameterMm);
    } else {
      setTargetGapMm(0);
    }
  };

  const handleChangePitch = (nextPitch: PitchOption) => {
    setPitch(nextPitch);
    const nextLc = getLeastCount(nextPitch, divisions);
    if (quizMode) {
      setQuizChallenge(generateQuizChallenge(nextPitch, divisions));
      setQuizInputs({ L: '', C: '', e: '', d: '' });
      setQuizEvaluation(null);
      setQuizRevealed(false);
    }
    setTargetGapMm((prev) => Math.max(0, Math.min(12, Math.round(prev / nextLc) * nextLc)));
  };

  const handleChangeDivisions = (nextDiv: DivisionsOption) => {
    setDivisions(nextDiv);
    const nextLc = getLeastCount(pitch, nextDiv);
    if (quizMode) {
      setQuizChallenge(generateQuizChallenge(pitch, nextDiv));
      setQuizInputs({ L: '', C: '', e: '', d: '' });
      setQuizEvaluation(null);
      setQuizRevealed(false);
    }
    setTargetGapMm((prev) => Math.max(0, Math.min(12, Math.round(prev / nextLc) * nextLc)));
  };

  const handleStepRotation = (turns: 1 | -1) => {
    setTargetGapMm((prev) => {
      const next = Math.max(0, Math.min(12, Number((prev + turns * pitch).toFixed(4))));
      return next;
    });
    setPitchFlashTrigger((n) => n + 1);
  };

  const handleSelectSpecimen = (id: SpecimenId) => {
    setSpecimenId(id);
    const d = SPECIMENS[id].defaultDiameterMm;
    setSpecimenDiameterMm(d);
    // Open spindle slightly wider than the new specimen so clamping feels interactive
    setTargetGapMm(Math.min(12, Number((d + 1.4).toFixed(2))));
  };

  const handleChangeSpecimenDiameter = (dMm: number) => {
    setSpecimenDiameterMm(dMm);
    if (specimenId !== 'custom') {
      setSpecimenId('custom');
    }
    // Keep spindle clamped if already clamped, or at least >= dMm
    setTargetGapMm((prev) => (prev <= dMm + 0.05 ? dMm : prev));
  };

  const handleClampRatchet = () => {
    setTargetGapMm(specimenDiameterMm);
    setRatchetTriggerCount((n) => n + 1);
    playRatchetClickSound(3);
  };

  const handleOpenSpindle = () => {
    setTargetGapMm(Math.min(12, Number((specimenDiameterMm + 2.5).toFixed(2))));
  };

  const handleCloseSpindleCompletely = () => {
    setTargetGapMm(0);
    setRatchetTriggerCount((n) => n + 1);
    playRatchetClickSound(2);
  };

  const handleToggleQuizMode = () => {
    if (!quizMode) {
      const challenge = generateQuizChallenge(pitch, divisions);
      setQuizChallenge(challenge);
      setQuizMode(true);
      setQuizViewStage('zero');
      setQuizInputs({ L: '', C: '', e: '', d: '' });
      setQuizEvaluation(null);
      setQuizRevealed(false);
    } else {
      setQuizMode(false);
      setTargetGapMm(0);
    }
  };

  const handleNewQuizChallenge = () => {
    const challenge = generateQuizChallenge(pitch, divisions);
    setQuizChallenge(challenge);
    setQuizViewStage('zero');
    setQuizInputs({ L: '', C: '', e: '', d: '' });
    setQuizEvaluation(null);
    setQuizRevealed(false);
  };

  const handleSetQuizViewStage = (stage: 'zero' | 'object') => {
    setQuizViewStage(stage);
    setRatchetTriggerCount((n) => n + 1);
    playRatchetClickSound(stage === 'object' ? 3 : 2);
  };

  const handleCheckQuiz = () => {
    const result = evaluateQuizInputs(
      quizChallenge,
      quizInputs.L,
      quizInputs.C,
      quizInputs.e,
      quizInputs.d,
      lc
    );
    setQuizEvaluation(result);
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col text-slate-950 bg-sky-50">
      {/* ================================================================= */}
      {/* TOP NAVIGATION & BRANDING BAR (Full-Bleed Edge-to-Edge)           */}
      {/* ================================================================= */}
      <header className="shrink-0 z-30 bg-white/95 backdrop-blur-md border-b border-sky-200 shadow-xs">
        <div className="w-full px-3 py-2 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
          {/* Left: Dynamic Studio Title */}
          <div className="min-w-0 shrink-0">
            <h1 className="text-sm sm:text-base lg:text-[17px] font-extrabold tracking-tight text-slate-950 whitespace-nowrap truncate max-w-[300px] sm:max-w-none">
              {copy.studioTitle}
            </h1>
          </div>

          {/* Center: 3 Interactive Lab Mode Tabs (Pill Navigation) */}
          <nav
            aria-label="Lab Modules"
            className="order-3 xl:order-2 w-full xl:w-auto flex items-center justify-start sm:justify-center gap-1 p-1 bg-sky-100/80 border border-sky-200 rounded-full overflow-x-auto"
          >
            {([
              { id: 1 as LabModule, label: copy.tabs.m1Short },
              { id: 2 as LabModule, label: copy.tabs.m2Short },
              { id: 3 as LabModule, label: copy.tabs.m3Short },
            ]).map((tab) => {
              const isActive = activeModule === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSwitchModule(tab.id)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-700 hover:text-slate-950 hover:bg-white/70'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Right: Language Switcher, Reset Button, and Bold Red Institution Badge */}
          <div className="order-2 xl:order-3 flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'bn' ? 'en' : 'bn'))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-sky-600" />
              <span>{copy.langToggleLabel}</span>
            </button>

            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white hover:bg-slate-50 border border-sky-200 text-slate-800 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
              <span>{copy.reset}</span>
            </button>

            <span className="bg-rose-50 border border-rose-300 text-rose-600 font-extrabold px-3 py-1 rounded-full text-sm whitespace-nowrap shrink-0">
              {copy.institutionBadge}
            </span>
          </div>
        </div>
      </header>

      {/* ================================================================= */}
      {/* FULL-BLEED 3-COLUMN SCIENTIFIC WORKBENCH (Zero Empty Margins)     */}
      {/* Left Dock (300px) | Maximized 60 FPS Canvas | Right (295px)       */}
      {/* ================================================================= */}
      <main className="flex-1 min-h-0 w-full p-2 flex flex-col lg:flex-row items-stretch gap-2">
        {/* Left Vertical Control Dock */}
        <LeftControlDock
          lang={lang}
          activeModule={activeModule}
          pitch={pitch}
          divisions={divisions}
          targetGapMm={effectiveGapMm}
          zeroErrorSteps={zeroErrorSteps}
          showAnatomyLabels={showAnatomyLabels}
          selectedAnatomy={selectedAnatomy}
          specimenId={specimenId}
          specimenDiameterMm={specimenDiameterMm}
          module3Tab={module3Tab}
          quizMode={quizMode}
          quizViewStage={quizViewStage}
          propMeasuredMm={propMeasuredMm}
          propUncertaintyMm={propUncertaintyMm}
          onChangePitch={handleChangePitch}
          onChangeDivisions={handleChangeDivisions}
          onStepRotation={handleStepRotation}
          onChangeGap={(val) => {
            if (!(activeModule === 3 && quizMode)) {
              setTargetGapMm(val);
            }
          }}
          onToggleAnatomyLabels={() => setShowAnatomyLabels((prev) => !prev)}
          onSelectAnatomy={setSelectedAnatomy}
          onSelectSpecimen={handleSelectSpecimen}
          onChangeSpecimenDiameter={handleChangeSpecimenDiameter}
          onClampRatchet={handleClampRatchet}
          onOpenSpindle={handleOpenSpindle}
          onChangeModule3Tab={(tab) => {
            setModule3Tab(tab);
            if (tab === 'zeroError' && !quizMode) {
              setTargetGapMm(0);
            }
          }}
          onCloseSpindleCompletely={handleCloseSpindleCompletely}
          onChangeZeroErrorSteps={setZeroErrorSteps}
          onToggleQuizMode={handleToggleQuizMode}
          onNewQuizChallenge={handleNewQuizChallenge}
          onSetQuizViewStage={handleSetQuizViewStage}
          onChangePropMeasured={setPropMeasuredMm}
          onChangePropUncertainty={setPropUncertaintyMm}
        />

        {/* Center Maximized 60 FPS Interactive Canvas Stage */}
        <section className="flex-1 min-w-0 min-h-0 flex flex-col">
          {activeModule === 3 && module3Tab === 'percentError' ? (
            <ErrorPropagationCanvas lang={lang} metrics={propMetrics} />
          ) : (
            <ScrewGaugeCanvas
              lang={lang}
              activeModule={activeModule}
              pitch={pitch}
              divisions={divisions}
              targetGapMm={effectiveGapMm}
              zeroErrorSteps={effectiveZeroErrorSteps}
              reading={reading}
              showAnatomyLabels={showAnatomyLabels}
              selectedAnatomy={selectedAnatomy}
              onSelectAnatomy={setSelectedAnatomy}
              specimenActive={effectiveSpecimenActive}
              specimenId={effectiveSpecimenId}
              specimenDiameterMm={effectiveSpecimenDiameter}
              hideReadingSpoilers={activeModule === 3 && module3Tab === 'zeroError' && quizMode}
              ratchetTriggerCount={ratchetTriggerCount}
              pitchFlashTrigger={pitchFlashTrigger}
              onUserChangeGap={(val) => {
                if (!(activeModule === 3 && quizMode)) {
                  setTargetGapMm(val);
                }
              }}
              onRatchetClamped={() => setRatchetTriggerCount((n) => n + 1)}
            />
          )}
        </section>

        {/* Right Telemetry Panel */}
        <RightTelemetryPanel
          lang={lang}
          activeModule={activeModule}
          reading={reading}
          selectedAnatomy={selectedAnatomy}
          specimenId={effectiveSpecimenId}
          specimenDiameterMm={effectiveSpecimenDiameter}
          isClamped={isClamped}
          module3Tab={module3Tab}
          quizMode={quizMode}
          quizChallenge={quizChallenge}
          quizInputs={quizInputs}
          quizEvaluation={quizEvaluation}
          quizRevealed={quizRevealed}
          propMetrics={propMetrics}
          onChangeQuizInput={(field, val) => {
            setQuizInputs((prev) => ({ ...prev, [field]: val }));
          }}
          onCheckQuiz={handleCheckQuiz}
          onRevealQuiz={() => setQuizRevealed(true)}
        />
      </main>
    </div>
  );
}
