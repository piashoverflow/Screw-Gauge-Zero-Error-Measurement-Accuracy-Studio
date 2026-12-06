import { AnatomyPartId, Language, SpecimenId, SpecimenSpec } from '../types/metrology';

export const SPECIMENS: Record<SpecimenId, SpecimenSpec> = {
  copperWire: {
    id: 'copperWire',
    defaultDiameterMm: 1.42,
    isCircularCrossSection: true,
    shape: 'wire',
  },
  metallicCoin: {
    id: 'metallicCoin',
    defaultDiameterMm: 2.15,
    isCircularCrossSection: false,
    shape: 'coin',
  },
  glassSlide: {
    id: 'glassSlide',
    defaultDiameterMm: 1.18,
    isCircularCrossSection: false,
    shape: 'slide',
  },
  leadShot: {
    id: 'leadShot',
    defaultDiameterMm: 3.64,
    isCircularCrossSection: true,
    shape: 'sphere',
  },
  custom: {
    id: 'custom',
    defaultDiameterMm: 4.25,
    isCircularCrossSection: true,
    shape: 'wire',
  },
};

export const ANATOMY_ORDER: AnatomyPartId[] = [
  'uFrame',
  'anvil',
  'spindle',
  'sleeve',
  'thimble',
  'ratchet',
];

export interface AnatomyText {
  name: string;
  shortLabel: string;
  description: string;
}

export interface StudioCopy {
  studioTitle: string;
  studioTitleShort: string;
  reset: string;
  langToggleLabel: string;
  institutionBadge: string;
  tabs: {
    m1Short: string;
    m1Full: string;
    m2Short: string;
    m2Full: string;
    m3Short: string;
    m3Full: string;
  };
  canvasHints: {
    dragThimble: string;
    loupeTitle: string;
    linearPin: string;
    datumLaser: string;
    ratchetClick: string;
    jawsClosed: string;
    spindleGap: string;
    pitchAdvance: string;
    clickAnatomyHint: string;
    toggleLoupe: string;
    loupeOn: string;
    loupeOff: string;
    zoomIn: string;
    zoomOut: string;
    resetView: string;
    panMode: string;
    rotateMode: string;
    focusAll: string;
    focusJaw: string;
    focusScale: string;
    zoomPanHint: string;
  };
  controls: {
    instrumentConfig: string;
    pitchLabel: string;
    pitchUnit: string;
    pitchNote10: string;
    pitchNote05: string;
    divisionsLabel: string;
    divisionsUnit: string;
    leastCountDerived: string;
    rotationControls: string;
    minusOneTurn: string;
    plusOneTurn: string;
    spindlePosition: string;
    showAnatomyLabels: string;
    anatomyExplorer: string;
    specimenSelection: string;
    customThickness: string;
    clampRatchet: string;
    openSpindle: string;
    zeroErrorWorkbench: string;
    percentErrorWorkbench: string;
    closeSpindleCompletely: string;
    zeroErrorSlider: string;
    zeroErrorPresets: string;
    presetNone: string;
    presetPositive: string;
    presetNegative: string;
    quizModeTitle: string;
    startQuiz: string;
    exitQuiz: string;
    newChallenge: string;
    inspectZeroError: string;
    measureMysteryObject: string;
    measuredValueLabel: string;
    uncertaintyLabel: string;
    quickComparePresets: string;
    thinWirePreset: string;
    mediumCoinPreset: string;
    thickRodPreset: string;
  };
  telemetry: {
    pitchAndLcTitle: string;
    formulaLabel: string;
    pitchRow: string;
    divisionsRow: string;
    lcRow: string;
    rotationStatus: string;
    fullRotations: string;
    axialAdvance: string;
    selectedComponent: string;
    liveReadingTitle: string;
    linearScaleL: string;
    circularDivC: string;
    circularReading: string;
    apparentDiameter: string;
    zeroErrorE: string;
    correctedDiameter: string;
    crossSectionArea: string;
    radiusLabel: string;
    inCm: string;
    inMetersSq: string;
    clampNoticeTitle: string;
    clampNoticeBody: string;
    zeroErrorStatusTitle: string;
    zeroErrorNone: string;
    zeroErrorPositive: string;
    zeroErrorNegative: string;
    zeroErrorRuleNone: string;
    zeroErrorRulePos: string;
    zeroErrorRuleNeg: string;
    zeroPositionBelow: string;
    zeroPositionAbove: string;
    zeroPositionAligned: string;
    quizCardTitle: string;
    quizInstructions: string;
    inputL: string;
    inputC: string;
    inputE: string;
    inputD: string;
    checkAnswer: string;
    revealAnswer: string;
    quizSuccess: string;
    quizPartial: string;
    expectedValue: string;
    propagationTitle: string;
    relativeErrorLabel: string;
    diameterErrorTitle: string;
    areaErrorTitle: string;
    volumeErrorTitle: string;
    insightTitle: string;
    insightBody: string;
    absoluteBounds: string;
  };
  specimens: Record<SpecimenId, { name: string; subtitle: string }>;
  anatomy: Record<AnatomyPartId, AnatomyText>;
  errorCanvas: {
    title: string;
    targetDimension: string;
    uncertaintyBand: string;
    comparisonTitle: string;
    thinWire: string;
    currentObj: string;
    thickRod: string;
    errorAmplification: string;
    length1x: string;
    area2x: string;
    volume3x: string;
  };
}

export const TRANSLATIONS: Record<Language, StudioCopy> = {
  bn: {
    studioTitle: 'স্ক্রু-গেইজ ও পরিমাপের ত্রুটি-নির্ভুলতা স্টুডিও',
    studioTitleShort: 'স্ক্রু-গেইজ স্টুডিও',
    reset: 'রিসেট',
    langToggleLabel: 'English',
    institutionBadge: 'উদ্ভাস',
    tabs: {
      m1Short: 'মডিউল ১: গঠন, পিচ ও LC',
      m1Full: 'মডিউল ১: গঠন, পিচ ও লঘিষ্ঠ গণন ল্যাব',
      m2Short: 'মডিউল ২: ব্যাস ও ক্ষেত্রফল',
      m2Full: 'মডিউল ২: সূক্ষ্ম বস্তুর ব্যাস ও ক্ষেত্রফল নির্ণয়',
      m3Short: 'মডিউল ৩: শূন্য ত্রুটি ও % ত্রুটি',
      m3Full: 'মডিউল ৩: শূন্য ত্রুটি, অনুশীলন ও শতকরা ত্রুটি',
    },
    canvasHints: {
      dragThimble: 'থিম্বল উপর-নিচে টেনে ঘোরান অথবা স্ক্রল করুন',
      loupeTitle: '৩.৫× জুম লেন্স',
      linearPin: 'রৈখিক পাঠ (L)',
      datumLaser: 'মূল রেখা ও বৃত্তাকার ভাগ (C)',
      ratchetClick: 'র‍্যাচেট ক্লিক! (সঠিক চাপ)',
      jawsClosed: 'নেহাই ও স্পিন্ডল স্পর্শ করেছে (d = 0)',
      spindleGap: 'ফাঁকা স্থান',
      pitchAdvance: '১ পূর্ণ ঘূর্ণন = ১ পিচ',
      clickAnatomyHint: 'পিনে ক্লিক করুন · স্ক্রল করে যেকোনো অংশ জুম করুন',
      toggleLoupe: '৩.৫× লেন্স',
      loupeOn: 'চালু',
      loupeOff: 'বন্ধ',
      zoomIn: 'জুম ইন',
      zoomOut: 'জুম আউট',
      resetView: 'ফিট ভিউ',
      panMode: 'প্যান (সরান)',
      rotateMode: 'থিম্বল ঘোরান',
      focusAll: 'সম্পূর্ণ',
      focusJaw: 'নেহাই/বস্তু',
      focusScale: 'স্কেল',
      zoomPanHint: 'স্ক্রল/ডাবল-ক্লিক করে যেকোনো স্থান জুম করুন · ড্র্যাগ করে সরান',
    },
    controls: {
      instrumentConfig: 'যন্ত্রের বিন্যাস ও লঘিষ্ঠ গণন',
      pitchLabel: 'স্ক্রু-এর পিচ (Pitch)',
      pitchUnit: 'mm',
      pitchNote10: '১.০ mm (প্রচলিত পাঠ্যবই)',
      pitchNote05: '০.৫ mm (সূক্ষ্ম মাইক্রোমিটার)',
      divisionsLabel: 'বৃত্তাকার স্কেলের মোট ভাগসংখ্যা (N)',
      divisionsUnit: 'ভাগ',
      leastCountDerived: 'লঘিষ্ঠ গণন (LC = পিচ / N)',
      rotationControls: 'থিম্বল ঘূর্ণন ও পিচ ভিজ্যুয়ালাইজার',
      minusOneTurn: '-১ পূর্ণ ঘূর্ণন (360°)',
      plusOneTurn: '+১ পূর্ণ ঘূর্ণন (360°)',
      spindlePosition: 'স্পিন্ডলের অবস্থান (বৃত্তাকার ঘূর্ণন)',
      showAnatomyLabels: 'গঠনের লেবেল পিন দেখাও',
      anatomyExplorer: 'স্ক্রু-গেইজের ৬টি মূল অংশ',
      specimenSelection: 'পরিমাপযোগ্য সূক্ষ্ম বস্তু নির্বাচন',
      customThickness: 'বস্তুর প্রকৃত ব্যাস / পুরুত্ব (d)',
      clampRatchet: 'র‍্যাচেট ঘোরাও (বস্তু আটকাও)',
      openSpindle: 'স্পিন্ডল খুলুন',
      zeroErrorWorkbench: 'যান্ত্রিক শূন্য ত্রুটি ও অনুশীলন',
      percentErrorWorkbench: 'পরিমাপের শতকরা ত্রুটি',
      closeSpindleCompletely: 'স্পিন্ডল ও নেহাই স্পর্শ করাও',
      zeroErrorSlider: 'যান্ত্রিক শূন্য ত্রুটি (e)',
      zeroErrorPresets: 'দ্রুত শূন্য ত্রুটি প্রিসেট',
      presetNone: 'ত্রুটি নেই (0.00)',
      presetPositive: 'ধনাত্মক (+0.04)',
      presetNegative: 'ঋণাত্মক (-0.03)',
      quizModeTitle: 'নিজেকে যাচাই করো (অনুশীলন কুইজ)',
      startQuiz: 'নিজেকে যাচাই করো শুরু',
      exitQuiz: 'কুইজ থেকে বের হও',
      newChallenge: 'নতুন অজানা বস্তু দাও',
      inspectZeroError: '১. শূন্য ত্রুটি দেখো (d = 0)',
      measureMysteryObject: '২. অজানা বস্তু মাপো',
      measuredValueLabel: 'পরিমাপকৃত ব্যাস / দৈর্ঘ্য (d)',
      uncertaintyLabel: 'চূড়ান্ত অনিশ্চয়তা (±Δd)',
      quickComparePresets: 'তুলনামূলক প্রিসেট',
      thinWirePreset: 'সরু তার (0.5 mm)',
      mediumCoinPreset: 'মুদ্রা (2.0 mm)',
      thickRodPreset: 'মোটা রড (5.0 mm)',
    },
    telemetry: {
      pitchAndLcTitle: 'পিচ ও লঘিষ্ঠ গণন বিশ্লেষণ',
      formulaLabel: 'গাণিতিক সূত্র',
      pitchRow: 'পিচ (Pitch)',
      divisionsRow: 'মোট ভাগসংখ্যা (N)',
      lcRow: 'লঘিষ্ঠ গণন (LC)',
      rotationStatus: 'ঘূর্ণন ও অক্ষীয় সরণ',
      fullRotations: 'মোট পূর্ণ ঘূর্ণন',
      axialAdvance: 'স্পিন্ডলের সরণ',
      selectedComponent: 'নির্বাচিত অংশের পরিচিতি',
      liveReadingTitle: 'ধাপে ধাপে পাঠ বিশ্লেষণ',
      linearScaleL: 'রৈখিক স্কেল পাঠ (L)',
      circularDivC: 'বৃত্তাকার স্কেলের ভাগ (C)',
      circularReading: 'বৃত্তাকার পাঠ (C × LC)',
      apparentDiameter: 'আপাত ব্যাস [L + C×LC]',
      zeroErrorE: 'যান্ত্রিক শূন্য ত্রুটি (±e)',
      correctedDiameter: 'প্রকৃত ব্যাস / পুরুত্ব (d)',
      crossSectionArea: 'প্রস্থচ্ছেদের ক্ষেত্রফল (A)',
      radiusLabel: 'ব্যাসার্ধ r = d/2',
      inCm: 'cm-এ',
      inMetersSq: 'm²-এ',
      clampNoticeTitle: 'বস্তুটি এখনও আটকানো হয়নি',
      clampNoticeBody: 'সঠিক পাঠ পেতে "র‍্যাচেট ঘোরাও" ক্লিক করুন অথবা থিম্বল ঘুরিয়ে বস্তুটিকে স্পর্শ করান।',
      zeroErrorStatusTitle: 'শূন্য ত্রুটি ক্যালিব্রেশন',
      zeroErrorNone: 'শূন্য ত্রুটি নেই (e = 0)',
      zeroErrorPositive: 'ধনাত্মক শূন্য ত্রুটি (+e)',
      zeroErrorNegative: 'ঋণাত্মক শূন্য ত্রুটি (-e)',
      zeroErrorRuleNone: 'বৃত্তাকার স্কেলের ০ দাগ মূল রেখার সাথে সম্পূর্ণ মিলে গেছে। কোনো সংশোধনের প্রয়োজন নেই।',
      zeroErrorRulePos: 'বৃত্তাকার ০ দাগ মূল রেখার নিচে রয়েছে। প্রকৃত পাঠ পেতে আপাত পাঠ থেকে +e বিয়োগ করতে হবে।',
      zeroErrorRuleNeg: 'বৃত্তাকার ০ দাগ মূল রেখার উপরে রয়েছে। প্রকৃত পাঠ পেতে আপাত পাঠের সাথে |e| যোগ করতে হবে।',
      zeroPositionBelow: '০ দাগ মূল রেখার নিচে',
      zeroPositionAbove: '০ দাগ মূল রেখার উপরে',
      zeroPositionAligned: '০ দাগ মূল রেখায় মিলেছে',
      quizCardTitle: 'নিজেকে যাচাই করো — উত্তর জমা দাও',
      quizInstructions: 'প্রথমে "শূন্য ত্রুটি দেখো" দিয়ে e নির্ণয় করো, এরপর "অজানা বস্তু মাপো" ক্লিক করে L, C ও প্রকৃত ব্যাস d বের করো।',
      inputL: 'রৈখিক স্কেল পাঠ L (mm)',
      inputC: 'বৃত্তাকার ভাগ C (পূর্ণসংখ্যা)',
      inputE: 'শূন্য ত্রুটি e (চিহ্নসহ mm)',
      inputD: 'প্রকৃত ব্যাস d (mm)',
      checkAnswer: 'উত্তর যাচাই করো',
      revealAnswer: 'সঠিক উত্তর দেখো',
      quizSuccess: 'অসাধারণ! তোমার চারটি পরিমাপই সম্পূর্ণ নির্ভুল হয়েছে।',
      quizPartial: 'আংশিক সঠিক — লাল চিহ্নিত ঘরগুলো জুম লেন্সে পুনরায় পরীক্ষা করো।',
      expectedValue: 'সঠিক মান',
      propagationTitle: 'শতকরা ত্রুটি বিস্তার (Error Propagation)',
      relativeErrorLabel: 'আপেক্ষিক ত্রুটি (Δd / d)',
      diameterErrorTitle: 'ব্যাস / দৈর্ঘ্যের শতকরা ত্রুটি (εd)',
      areaErrorTitle: 'ক্ষেত্রফলের শতকরা ত্রুটি (A ∝ d² → 2×εd)',
      volumeErrorTitle: 'আয়তনের শতকরা ত্রুটি (V ∝ d³ → 3×εd)',
      insightTitle: 'পরিমাপ নির্ভুলতা বিশ্লেষণ',
      insightBody: 'একই যন্ত্র (Δd) দিয়ে ০.৫ mm সরু তার মাপলে ৫.০ mm রডের তুলনায় শতকরা ত্রুটি ১০ গুণ বেশি হয়!',
      absoluteBounds: 'সম্ভাব্য প্রকৃত মানের সীমা',
    },
    specimens: {
      copperWire: { name: 'সরু তামার তার', subtitle: 'নলাকার তার (d ≈ 1.42 mm)' },
      metallicCoin: { name: 'ধাতব মুদ্রা', subtitle: 'সমতল পুরুত্ব (d ≈ 2.15 mm)' },
      glassSlide: { name: 'কাঁচের স্লাইড', subtitle: 'মাইক্রোস্কোপ স্লাইড (d ≈ 1.18 mm)' },
      leadShot: { name: 'ক্ষুদ্র সীসার গুলি', subtitle: 'গোলকীয় ব্যাস (d ≈ 3.64 mm)' },
      custom: { name: 'কাস্টম নমুনা', subtitle: 'ইচ্ছামতো পুরুত্ব (0.05 – 12.00 mm)' },
    },
    anatomy: {
      uFrame: {
        name: 'U-আকৃতির ফ্রেম (U-Shaped Frame)',
        shortLabel: 'U-ফ্রেম',
        description: 'শক্ত ধাতব অর্ধবৃত্তাকার ফ্রেম, যার এক প্রান্তে স্থির নেহাই এবং অপর প্রান্তে স্কেলযুক্ত স্লিভ দৃঢ়ভাবে যুক্ত থাকে।',
      },
      anvil: {
        name: 'নেহাই (Anvil)',
        shortLabel: 'নেহাই',
        description: 'ফ্রেমের বাম প্রান্তে দৃঢ়ভাবে বসানো শক্ত ইস্পাতের দণ্ড, যার সমতল মুখে পরিমাপযোগ্য বস্তুটিকে ঠেকিয়ে রাখা হয়।',
      },
      spindle: {
        name: 'স্ক্রু বা স্পিন্ডল (Spindle)',
        shortLabel: 'স্পিন্ডল',
        description: 'সূক্ষ্ম প্যাঁচযুক্ত চলমান ইস্পাতের দণ্ড; থিম্বল ঘোরালে এটি অক্ষ বরাবর এগিয়ে বস্তুকে নেহাই-এর সাথে আটকে ধরে।',
      },
      sleeve: {
        name: 'রৈখিক স্কেল বা স্লিভ (Sleeve / Linear Scale)',
        shortLabel: 'রৈখিক স্কেল',
        description: 'স্থির নলাকার ব্যারেল, যার গায়ে মিলিমিটার (mm) দাগ এবং একটি আনুভূমিক মূল রেখা (Datum Line) অঙ্কিত থাকে।',
      },
      thimble: {
        name: 'বৃত্তাকার স্কেল বা থিম্বল (Thimble)',
        shortLabel: 'বৃত্তাকার স্কেল',
        description: 'ঘূর্ণায়মান ঢালু ড্রাম, যার পরিধি বরাবর ৫০ বা ১০০টি সমান বৃত্তাকার ভাগ কাটা থাকে। ১ পূর্ণ ঘূর্ণনে এটি ১ পিচ সরে।',
      },
      ratchet: {
        name: 'র‍্যাচেট নব (Ratchet Knob)',
        shortLabel: 'র‍্যাচেট নব',
        description: 'ডান প্রান্তের স্লিপ-ক্লাচ নব; বস্তুর ওপর সঠিক ও সুষম চাপ তৈরি হলেই এটি "ক্লিক" শব্দ করে ঘুরে যায় এবং অতিরিক্ত চাপ রোধ করে।',
      },
    },
    errorCanvas: {
      title: 'অনিশ্চয়তা ব্যান্ড ও ত্রুটি বিস্তার ভিজ্যুয়ালাইজার',
      targetDimension: 'লক্ষ্যমাত্রা (d)',
      uncertaintyBand: 'অনিশ্চয়তা ব্যান্ড (±Δd)',
      comparisonTitle: 'একই যন্ত্রে (Δd) সরু তার বনাম মোটা রডের শতকরা ত্রুটির তুলনা',
      thinWire: 'সরু তার (0.50 mm)',
      currentObj: 'বর্তমান পরিমাপ',
      thickRod: 'মোটা রড (5.00 mm)',
      errorAmplification: 'ঘাত বৃদ্ধির সাথে শতকরা ত্রুটির গুণিতক বিস্তার',
      length1x: 'দৈর্ঘ্য / ব্যাস (1×)',
      area2x: 'ক্ষেত্রফল A ∝ d² (2×)',
      volume3x: 'আয়তন V ∝ d³ (3×)',
    },
  },
  en: {
    studioTitle: 'Screw Gauge & Measurement Accuracy Studio',
    studioTitleShort: 'Screw Gauge Studio',
    reset: 'Reset',
    langToggleLabel: 'বাংলা',
    institutionBadge: 'উদ্ভাস',
    tabs: {
      m1Short: 'Module 1: Anatomy & LC',
      m1Full: 'Module 1: Anatomy, Pitch & Least Count',
      m2Short: 'Module 2: Diameter & Area',
      m2Full: 'Module 2: Precision Diameter & Area',
      m3Short: 'Module 3: Zero Error & % Error',
      m3Full: 'Module 3: Zero Error, Quiz & % Error',
    },
    canvasHints: {
      dragThimble: 'Drag thimble vertically up/down or scroll to rotate',
      loupeTitle: '3.5× Zoom Loupe',
      linearPin: 'Linear Scale (L)',
      datumLaser: 'Datum Line & Circular (C)',
      ratchetClick: 'Ratchet Click! (Optimal Pressure)',
      jawsClosed: 'Anvil & Spindle Contact (d = 0)',
      spindleGap: 'Jaw Gap',
      pitchAdvance: '1 Full Turn = 1 Pitch',
      clickAnatomyHint: 'Click pins to inspect · Scroll anywhere to zoom in',
      toggleLoupe: '3.5× Loupe',
      loupeOn: 'On',
      loupeOff: 'Off',
      zoomIn: 'Zoom In',
      zoomOut: 'Zoom Out',
      resetView: 'Fit View',
      panMode: 'Pan View',
      rotateMode: 'Rotate Thimble',
      focusAll: 'Fit All',
      focusJaw: 'Jaw / Object',
      focusScale: 'Scale',
      zoomPanHint: 'Scroll or double-click anywhere to zoom · Drag canvas to pan',
    },
    controls: {
      instrumentConfig: 'Instrument Setup & Least Count',
      pitchLabel: 'Screw Pitch (P)',
      pitchUnit: 'mm',
      pitchNote10: '1.0 mm (Standard Textbook)',
      pitchNote05: '0.5 mm (Fine Micrometer)',
      divisionsLabel: 'Circular Scale Divisions (N)',
      divisionsUnit: 'divs',
      leastCountDerived: 'Least Count (LC = Pitch / N)',
      rotationControls: 'Thimble Rotation & Pitch Visualizer',
      minusOneTurn: '-1 Full Rotation (360°)',
      plusOneTurn: '+1 Full Rotation (360°)',
      spindlePosition: 'Spindle Axial Position',
      showAnatomyLabels: 'Show Anatomy Labels',
      anatomyExplorer: '6 Core Micrometer Components',
      specimenSelection: 'Precision Specimen Selection',
      customThickness: 'Specimen Thickness / Diameter (d)',
      clampRatchet: 'Turn Ratchet to Clamp',
      openSpindle: 'Open Spindle',
      zeroErrorWorkbench: 'Zero Error & Self-Test Quiz',
      percentErrorWorkbench: 'Percentage Error Propagation',
      closeSpindleCompletely: 'Close Spindle Completely (d = 0)',
      zeroErrorSlider: 'Mechanical Zero Error (e)',
      zeroErrorPresets: 'Quick Zero Error Presets',
      presetNone: 'No Error (0.00)',
      presetPositive: 'Positive (+0.04)',
      presetNegative: 'Negative (-0.03)',
      quizModeTitle: 'Practice Quiz Mode (Self-Test)',
      startQuiz: 'Start Self-Test Quiz',
      exitQuiz: 'Exit Quiz Mode',
      newChallenge: 'New Mystery Specimen',
      inspectZeroError: '1. Check Zero Error (d = 0)',
      measureMysteryObject: '2. Clamp Mystery Object',
      measuredValueLabel: 'Measured Diameter / Length (d)',
      uncertaintyLabel: 'Absolute Uncertainty (±Δd)',
      quickComparePresets: 'Comparison Presets',
      thinWirePreset: 'Thin Wire (0.5 mm)',
      mediumCoinPreset: 'Coin (2.0 mm)',
      thickRodPreset: 'Thick Rod (5.0 mm)',
    },
    telemetry: {
      pitchAndLcTitle: 'Pitch & Least Count Derivation',
      formulaLabel: 'Formula',
      pitchRow: 'Pitch (P)',
      divisionsRow: 'Total Divisions (N)',
      lcRow: 'Least Count (LC)',
      rotationStatus: 'Rotation & Axial Advance',
      fullRotations: 'Full Rotations',
      axialAdvance: 'Spindle Advance',
      selectedComponent: 'Selected Component Details',
      liveReadingTitle: 'Step-by-Step Reading Telemetry',
      linearScaleL: 'Linear Scale Reading (L)',
      circularDivC: 'Circular Scale Division (C)',
      circularReading: 'Circular Reading (C × LC)',
      apparentDiameter: 'Apparent Diameter [L + C×LC]',
      zeroErrorE: 'Mechanical Zero Error (±e)',
      correctedDiameter: 'Corrected Diameter / Thickness (d)',
      crossSectionArea: 'Cross-Sectional Area (A)',
      radiusLabel: 'Radius r = d/2',
      inCm: 'in cm',
      inMetersSq: 'in m²',
      clampNoticeTitle: 'Specimen Not Clamped Yet',
      clampNoticeBody: 'Click "Turn Ratchet to Clamp" or rotate the thimble until the spindle touches the specimen.',
      zeroErrorStatusTitle: 'Zero Error Calibration',
      zeroErrorNone: 'No Zero Error (e = 0)',
      zeroErrorPositive: 'Positive Zero Error (+e)',
      zeroErrorNegative: 'Negative Zero Error (-e)',
      zeroErrorRuleNone: 'Circular 0 aligns exactly with the datum line. No correction required.',
      zeroErrorRulePos: 'Circular 0 lies below the datum line. Subtract +e from apparent reading.',
      zeroErrorRuleNeg: 'Circular 0 lies above the datum line. Add |e| to apparent reading.',
      zeroPositionBelow: '0 lies below datum line',
      zeroPositionAbove: '0 lies above datum line',
      zeroPositionAligned: '0 aligns with datum line',
      quizCardTitle: 'Self-Test Quiz — Submit Reading',
      quizInstructions: 'First inspect Zero Error with closed jaws (d = 0), then clamp the mystery specimen and compute L, C, e, and corrected d.',
      inputL: 'Linear Scale L (mm)',
      inputC: 'Circular Division C (integer)',
      inputE: 'Zero Error e (signed mm)',
      inputD: 'Corrected Diameter d (mm)',
      checkAnswer: 'Check Answers',
      revealAnswer: 'Reveal Solution',
      quizSuccess: 'Excellent! All four metrology readings are spot-on.',
      quizPartial: 'Partially correct — re-check highlighted fields using the 3.5× zoom loupe.',
      expectedValue: 'Expected',
      propagationTitle: 'Percentage Error Propagation',
      relativeErrorLabel: 'Relative Error (Δd / d)',
      diameterErrorTitle: 'Diameter Percentage Error (εd)',
      areaErrorTitle: 'Cross-Section Area Error (A ∝ d² → 2×εd)',
      volumeErrorTitle: 'Sphere/Cylinder Volume Error (V ∝ d³ → 3×εd)',
      insightTitle: 'Accuracy Insight',
      insightBody: 'With the same uncertainty Δd, measuring a 0.5 mm thin wire yields 10× greater percentage error than a 5.0 mm rod.',
      absoluteBounds: 'True Value Tolerance Bounds',
    },
    specimens: {
      copperWire: { name: 'Thin Copper Wire', subtitle: 'Cylindrical wire (d ≈ 1.42 mm)' },
      metallicCoin: { name: 'Metallic Coin', subtitle: 'Planar thickness (d ≈ 2.15 mm)' },
      glassSlide: { name: 'Glass Microscope Slide', subtitle: 'Optical glass (d ≈ 1.18 mm)' },
      leadShot: { name: 'Lead Shot Sphere', subtitle: 'Spherical diameter (d ≈ 3.64 mm)' },
      custom: { name: 'Custom Specimen', subtitle: 'Adjustable thickness (0.05 – 12.00 mm)' },
    },
    anatomy: {
      uFrame: {
        name: 'U-Shaped Frame',
        shortLabel: 'U-Frame',
        description: 'Rigid curved forged-steel frame holding the fixed anvil on the left and the graduated barrel sleeve on the right.',
      },
      anvil: {
        name: 'Anvil',
        shortLabel: 'Anvil',
        description: 'Hardened stationary steel stud on the left jaw providing a flat, wear-resistant reference face for the specimen.',
      },
      spindle: {
        name: 'Spindle (Screw)',
        shortLabel: 'Spindle',
        description: 'Precision-threaded movable steel shaft that advances axially toward the anvil as the thimble rotates.',
      },
      sleeve: {
        name: 'Sleeve (Linear Scale)',
        shortLabel: 'Linear Scale',
        description: 'Stationary cylindrical barrel etched with millimeter graduations and the horizontal Datum / Reference Line.',
      },
      thimble: {
        name: 'Thimble (Circular Scale)',
        shortLabel: 'Circular Scale',
        description: 'Rotating beveled drum divided into 50 or 100 equal circular divisions; one 360° turn moves the spindle by 1 Pitch.',
      },
      ratchet: {
        name: 'Ratchet Knob',
        shortLabel: 'Ratchet Knob',
        description: 'Slip-clutch knob at the right end that clicks safely once uniform contact pressure is reached, preventing over-compression.',
      },
    },
    errorCanvas: {
      title: 'Uncertainty Band & Error Propagation Visualizer',
      targetDimension: 'Target Dimension (d)',
      uncertaintyBand: 'Uncertainty Band (±Δd)',
      comparisonTitle: 'Same Instrument (Δd): Thin Wire vs. Thick Rod % Error',
      thinWire: 'Thin Wire (0.50 mm)',
      currentObj: 'Current Dimension',
      thickRod: 'Thick Rod (5.00 mm)',
      errorAmplification: 'Power-Law Error Amplification',
      length1x: 'Length / Diameter (1×)',
      area2x: 'Area A ∝ d² (2×)',
      volume3x: 'Volume V ∝ d³ (3×)',
    },
  },
};
