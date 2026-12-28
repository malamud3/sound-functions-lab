(function (root) {
  'use strict';

  const NS = (root.SoundMath = root.SoundMath || {});
  const STORAGE_KEY = 'soundFunctionsCourse_v1';
  const THEME_KEY = 'soundFunctionsTheme_v1';

  const CONCEPT_IDS = ['sign', 'direction', 'slope', 'system', 'vertex', 'corner', 'domain'];
  const CONFIDENCE_EXPECTED = { 1: 33, 2: 67, 3: 95 };

  function createDefaultAnalytics() {
    const concepts = {};
    for (let i = 0; i < CONCEPT_IDS.length; i++) {
      concepts[CONCEPT_IDS[i]] = { correct: 0, total: 0 };
    }
    return {
      concepts: concepts,
      confidence: [],
      predictions: { correct: 0, total: 0 },
      selfExplain: { correct: 0, total: 0 },
      hintsUsed: 0
    };
  }

  function mergeAnalytics(raw) {
    const base = createDefaultAnalytics();
    if (!raw || typeof raw !== 'object') return base;
    if (raw.concepts && typeof raw.concepts === 'object') {
      for (let i = 0; i < CONCEPT_IDS.length; i++) {
        const id = CONCEPT_IDS[i];
        const c = raw.concepts[id];
        if (c && typeof c.correct === 'number' && typeof c.total === 'number') {
          base.concepts[id] = { correct: Math.max(0, c.correct), total: Math.max(0, c.total) };
        }
      }
    }
    if (Array.isArray(raw.confidence)) {
      base.confidence = raw.confidence
        .filter(function (x) { return x && (x.level === 1 || x.level === 2 || x.level === 3) && typeof x.correct === 'boolean'; })
        .slice(-50);
    }
    if (raw.predictions && typeof raw.predictions.correct === 'number' && typeof raw.predictions.total === 'number') {
      base.predictions = { correct: Math.max(0, raw.predictions.correct), total: Math.max(0, raw.predictions.total) };
    }
    if (raw.selfExplain && typeof raw.selfExplain.correct === 'number' && typeof raw.selfExplain.total === 'number') {
      base.selfExplain = { correct: Math.max(0, raw.selfExplain.correct), total: Math.max(0, raw.selfExplain.total) };
    }
    if (typeof raw.hintsUsed === 'number' && Number.isFinite(raw.hintsUsed)) {
      base.hintsUsed = Math.max(0, raw.hintsUsed);
    }
    return base;
  }

  function computeCalibration(confidenceArr) {
    if (!Array.isArray(confidenceArr) || confidenceArr.length < 2) {
      return {
        status: 'insufficient',
        count: Array.isArray(confidenceArr) ? confidenceArr.length : 0,
        meanConfidence: null,
        meanAccuracy: null,
        diff: 0
      };
    }
    let sumExpected = 0;
    let correctCount = 0;
    for (let i = 0; i < confidenceArr.length; i++) {
      const entry = confidenceArr[i];
      sumExpected += CONFIDENCE_EXPECTED[entry.level] || 67;
      if (entry.correct) correctCount++;
    }
    const n = confidenceArr.length;
    const meanConfidence = Math.round(sumExpected / n);
    const meanAccuracy = Math.round((correctCount / n) * 100);
    const diff = meanConfidence - meanAccuracy;
    let status = 'calibrated';
    if (diff > 15) status = 'overconfident';
    else if (diff < -15) status = 'underconfident';
    return {
      status: status,
      count: n,
      meanConfidence: meanConfidence,
      meanAccuracy: meanAccuracy,
      diff: diff
    };
  }

  function loadProgress(totalLessons) {
    const progress = {
      lessonId: 1,
      stepIdx: 0,
      completedSteps: {},
      completedLessons: {},
      completedWarmups: {},
      exitTickets: {},
      lastExamScore: null,
      lastExamTotal: null,
      analytics: createDefaultAnalytics(),
      hasExplicitHashStep: false
    };

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.lessonId >= 1 && parsed.lessonId <= totalLessons) {
          progress.lessonId = parsed.lessonId;
        }
        if (typeof parsed.stepIdx === 'number' && parsed.stepIdx >= 0) {
          progress.stepIdx = parsed.stepIdx;
        }
        if (parsed.completedSteps && typeof parsed.completedSteps === 'object') {
          progress.completedSteps = parsed.completedSteps;
        }
        if (parsed.completedLessons && typeof parsed.completedLessons === 'object') {
          progress.completedLessons = parsed.completedLessons;
        }
        if (parsed.completedWarmups && typeof parsed.completedWarmups === 'object') {
          progress.completedWarmups = parsed.completedWarmups;
        }
        if (parsed.exitTickets && typeof parsed.exitTickets === 'object') {
          progress.exitTickets = parsed.exitTickets;
        }
        if (typeof parsed.lastExamScore === 'number' && Number.isFinite(parsed.lastExamScore)) {
          progress.lastExamScore = parsed.lastExamScore;
        }
        if (typeof parsed.lastExamTotal === 'number' && Number.isFinite(parsed.lastExamTotal) && parsed.lastExamTotal > 0) {
          progress.lastExamTotal = parsed.lastExamTotal;
        }
        progress.analytics = mergeAnalytics(parsed.analytics);
      }
    } catch (_) {
      // Ignore unavailable or malformed localStorage
    }

    // Allow teacher hash link override (e.g. #lesson=3&step=1)
    if (root.location && root.location.hash) {
      const qs = new URLSearchParams(root.location.hash.slice(1));
      const l = parseInt(qs.get('lesson'), 10);
      const s = parseInt(qs.get('step'), 10);
      if (l >= 1 && l <= totalLessons) {
        progress.lessonId = l;
        progress.stepIdx = s >= 0 ? s : 0;
        progress.hasExplicitHashStep = qs.has('step');
      }
    }

    return progress;
  }

  function saveProgress(progress) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        lessonId: progress.lessonId,
        stepIdx: progress.stepIdx,
        completedSteps: progress.completedSteps,
        completedLessons: progress.completedLessons,
        completedWarmups: progress.completedWarmups || {},
        exitTickets: progress.exitTickets || {},
        lastExamScore: typeof progress.lastExamScore === 'number' ? progress.lastExamScore : null,
        lastExamTotal: typeof progress.lastExamTotal === 'number' ? progress.lastExamTotal : null,
        analytics: mergeAnalytics(progress.analytics)
      }));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  function resetProgress() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
    return {
      lessonId: 1,
      stepIdx: 0,
      completedSteps: {},
      completedLessons: {},
      completedWarmups: {},
      exitTickets: {},
      lastExamScore: null,
      lastExamTotal: null,
      analytics: createDefaultAnalytics(),
      hasExplicitHashStep: false
    };
  }

  function loadTheme() {
    try {
      const t = localStorage.getItem(THEME_KEY);
      if (t === 'light' || t === 'dark') return t;
    } catch (_) {}
    return 'dark';
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(THEME_KEY, theme === 'light' ? 'light' : 'dark');
    } catch (_) {}
  }

  NS.Storage = {
    STORAGE_KEY: STORAGE_KEY,
    THEME_KEY: THEME_KEY,
    createDefaultAnalytics: createDefaultAnalytics,
    computeCalibration: computeCalibration,
    loadProgress: loadProgress,
    saveProgress: saveProgress,
    resetProgress: resetProgress,
    loadTheme: loadTheme,
    saveTheme: saveTheme
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = NS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
