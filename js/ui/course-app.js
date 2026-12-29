(function (root) {
  'use strict';

  const NS = root.SoundMath;
  const audio = NS.audio;
  const Studio = NS.Studio;
  const $ = NS.UI.$;
  const X_MIN = -6;
  const X_MAX = 6;

  const state = {
    view: 'course', // 'course' | 'free'
    theme: 'dark',
    lessonId: 1,
    stepIdx: 0,
    completedSteps: {},
    completedLessons: {},
    completedWarmups: {},
    exitTickets: {},
    lastExamScore: null,
    lastExamTotal: null,
    analytics: NS.Storage.createDefaultAnalytics(),
    warmupActive: false,
    objectivesCollapsed: false,
    step: {
      fnA: null,
      fnB: null,
      presetId: 'constant',
      params: {},
      yourParams: {},
      yourFn: null,
      keyPoints: null,
      intersections: [],
      currentX: X_MIN,
      displayX: X_MIN,
      isPlaying: false,
      playWhich: 'A',
      traced: false,
      playMode: 'continuous',
      scaleMode: 'continuous',
      layers: { showKeyPoints: true, showSteps: false, showSignZones: false, showTangent: false, showPianoAxis: false },
      activePianoY: null,
      pianoHits: [],
      pinnedPoints: null,
      verticalLine: null,
      extraLines: null,
      verticalTriggered: false,
      hitPinnedSet: null,
      symTimer: null,
      lastStepInt: -999,
      lastBeatInt: -999,
      missionDone: false,
      answered: false,
      revealed: false,
      userSketch: [],
      galleryIdx: 0,
      examIdx: 0,
      examScore: 0,
      examItems: [],
      warmupIdx: 0,
      warmupItems: [],
      warmupDuet: false,
      predictionLocked: false,
      predictionRevealed: false,
      scaffoldsFaded: false,
      fadedLayerBackup: null,
      hintCountedThisStep: false,
      onSample: null, onAudioObserved: null,
      onAudioCompleted: null
    }
  };

  let courseRenderer = null;
  let lastFrame = 0;

  function getCurrentLesson() { return NS.getLessonById(state.lessonId); }

  function getCurrentStep() {
    const lesson = getCurrentLesson();
    state.stepIdx = Math.max(0, Math.min(lesson.steps.length - 1, state.stepIdx));
    return lesson.steps[state.stepIdx];
  }

  function stopAllAudio() {
    state.step.isPlaying = false;
    state.step.paused = false;
    if (state.step.symTimer) {
      clearTimeout(state.step.symTimer);
      state.step.symTimer = null;
    }
    if (NS.FreeLab) NS.FreeLab.stop();
    audio.stopAll();
    const stage = $('courseStage');
    if (stage) stage.classList.remove('is-playing');
    syncPlayLabels();
  }

  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    document.querySelector('meta[name="theme-color"]').content=state.theme==='dark'?'#0b0c13':'#f6f7fb';
    const btn = $('btnThemeToggle');
    Studio.label(btn, state.theme === 'dark' ? 'sun' : 'moon', state.theme === 'dark' ? 'מעבר למצב בהיר' : 'מעבר למצב כהה');
    Studio.paintRibbon();
  }

  function hideDragHint() {
    const hint = $('canvasDragHint');
    if (hint) hint.classList.add('hidden');
  }

  function ensureAnalytics() {
    if (!state.analytics || typeof state.analytics !== 'object') {
      state.analytics = NS.Storage.createDefaultAnalytics();
    }
    return state.analytics;
  }

  function recordAssessment(entry) {
    if (!entry) return;
    const a = ensureAnalytics();
    if (entry.concept && a.concepts[entry.concept]) {
      a.concepts[entry.concept].total++;
      if (entry.ok) a.concepts[entry.concept].correct++;
    }
    if (entry.confidenceLevel === 1 || entry.confidenceLevel === 2 || entry.confidenceLevel === 3) {
      a.confidence.push({ level: entry.confidenceLevel, correct: !!entry.ok });
      if (a.confidence.length > 50) a.confidence = a.confidence.slice(-50);
    }
    NS.Storage.saveProgress(state);
  }

  function recordPrediction(ok) {
    const a = ensureAnalytics();
    a.predictions.total++;
    if (ok) a.predictions.correct++;
    NS.Storage.saveProgress(state);
  }

  function recordSelfExplain(ok) {
    const a = ensureAnalytics();
    a.selfExplain.total++;
    if (ok) a.selfExplain.correct++;
    NS.Storage.saveProgress(state);
  }

  function saveExitTicket(lessonId, data) {
    if (!state.exitTickets || typeof state.exitTickets !== 'object') state.exitTickets = {};
    state.exitTickets[lessonId] = data;
    return NS.Storage.saveProgress(state);
  }

  function renderLessonObjectives(lesson, expandDefault) {
    const bar = $('lessonObjectivesBar');
    const list = $('lessonObjectivesList');
    const btn = $('btnToggleObjectives');
    if (!bar || !list) return;
    if (!lesson || !Array.isArray(lesson.objectives) || !lesson.objectives.length) {
      bar.style.display = 'none';
      return;
    }
    bar.style.display = 'block';
    list.innerHTML = '';
    lesson.objectives.forEach(function (obj) {
      const li = document.createElement('li');
      li.textContent = obj;
      list.appendChild(li);
    });
    state.objectivesCollapsed = !expandDefault;
    bar.classList.toggle('collapsed', state.objectivesCollapsed);
    if (btn) btn.setAttribute('aria-expanded', state.objectivesCollapsed ? 'false' : 'true');
  }

  function countAid() {
    ensureAnalytics().hintsUsed++;
    NS.Storage.saveProgress(state);
  }

  function toggleScaffolds() {
    const st = getCurrentStep();
    const cs = state.step;
    cs.scaffoldsFaded = !cs.scaffoldsFaded;
    const fadeKeys = Array.isArray(st.fadeLayers) ? st.fadeLayers : [];
    if (cs.scaffoldsFaded) {
      fadeKeys.forEach(function (k) { cs.layers[k] = false; });
    } else {
      if (cs.fadedLayerBackup) {
        fadeKeys.forEach(function (k) { cs.layers[k] = !!cs.fadedLayerBackup[k]; });
      }
      if (!cs.hintCountedThisStep) {
        cs.hintCountedThisStep = true;
        ensureAnalytics().hintsUsed++;
        NS.Storage.saveProgress(state);
      }
    }
  }

  function syncPlayLabels() {
    const cs=state.step;
    const st=state.warmupActive ? {type:'quiz'} : getCurrentStep();
    const duet=st.type==='duet_listen'||(st.type==='calculate'&&!!st.fnB);
    const pair=st.type==='pairs';
    const tune=st.type==='tune';
    const playing = id => cs.isPlaying && cs.playWhich===id;
    const main=$('btnCoursePlay');
    const buildWait=!state.warmupActive && st.type==='build_linear' && !cs.fnA && !cs.verticalLine;
    main.disabled=cs.predictionLocked || buildWait;
    $('btnCourseReset').disabled=cs.predictionLocked || buildWait;
    $('courseStage').classList.toggle('locked',!!cs.predictionLocked);
    $('focusHint').hidden=!cs.predictionLocked;
    const action=cs.predictionLocked?'בחרו תחזית כדי להאזין':buildWait?'בנו את הישר כדי להאזין':tune?'האזנה ליעד':duet?'האזנה לדואט':pair?'האזנה לקטע A':'ניגון';
    const on=playing(duet?'duet':'A');
    Studio.label(main,on?'pause':'play',on?'השהיה':action,pair?'A':tune?'יעד':'');
    const other=playing(tune?'yours':'B');
    Studio.label($('btnCoursePlayB'),other?'pause':'play',other?'השהיה':tune?'האזנה לכיוון שלכם':'האזנה לקטע B',tune?'שלי':'B');
    Studio.label($('btnCoursePlayDuet'),playing('duet')?'pause':'play',playing('duet')?'השהיה':'השוואה בדואט','דואט');
    const check=document.querySelector('.listen-check');
    if(check)check.innerHTML=Studio.icon(on?'pause':'headset')+(on?'השהיה':cs.paused?'המשך האזנה':'האזינו ובדקו');
    $('btnGraphGrid').hidden=(state.warmupActive||['quiz','sketch_quiz','pairs','final_exam'].includes(st.type))&&!cs.revealed;
  }

  function computeTrackStats(track) {
    const lessons = track
      ? NS.COURSE_LESSONS.filter(function (l) { return l.track === track; })
      : NS.COURSE_LESSONS;
    let totalSteps = 0;
    let doneSteps = 0;
    let doneLessons = 0;
    lessons.forEach(function (les) {
      totalSteps += les.steps.length;
      if (state.completedLessons[les.id]) doneLessons++;
      for (let i = 0; i < les.steps.length; i++) {
        if (state.completedSteps[les.id + ':' + i]) doneSteps++;
      }
    });
    const pct = totalSteps ? Math.min(100, Math.round((doneSteps / totalSteps) * 100)) : 0;
    return {
      doneSteps: doneSteps,
      totalSteps: totalSteps,
      doneLessons: doneLessons,
      totalLessons: lessons.length,
      pct: pct
    };
  }

  function maybeAppendCoreCompleteBanner(review) {
    if (!review || state.lessonId !== 4) return;
    const lesson = getCurrentLesson();
    if (state.stepIdx !== lesson.steps.length - 1) return;
    if (review.querySelector('.core-complete-banner')) return;
    const core = computeTrackStats('grade8');
    if (core.doneLessons < core.totalLessons) return;
    const banner = document.createElement('div');
    banner.className = 'core-complete-banner';
    const text = document.createElement('div');
    text.innerHTML = '<strong>כל הכבוד!</strong> השלמתם את שיעורי כיתה ח׳.';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-primary';
    btn.textContent = 'לכיתה ט׳ · שיעור 5 ←';
    btn.addEventListener('click', function () { enterLesson(5); });
    banner.appendChild(text);
    banner.appendChild(btn);
    review.prepend(banner);
    review.hidden = false;
  }

  function updateHeaderProgress() {
    const stats = computeTrackStats(null);
    $('headerLessonProgress').textContent = 'שיעור ' + state.lessonId + ' מתוך ' + NS.COURSE_LESSONS.length;
    $('headerStepProgress').textContent = 'התקדמות בקורס · ' + stats.pct + '%';
    $('headerProgressBar').style.width = stats.pct + '%';
  }

  function renderStepPills() {
    const lesson = getCurrentLesson();
    const box = $('stepPills');
    box.innerHTML = '';

    const warmupItems = NS.getWarmupForLesson ? NS.getWarmupForLesson(lesson.id) : [];
    if (warmupItems.length > 0) {
      const wDone = !!(state.completedWarmups && state.completedWarmups[lesson.id]);
      const wNode = document.createElement('button');
      wNode.className = 'step-node warmup-node' + (state.warmupActive ? ' active' : '') + (wDone ? ' done' : '');
      wNode.innerHTML =
        '<span class="step-num">' + (wDone ? '✓' : '↺') + '</span>' +
        '<span>חימום</span>';
      if(state.warmupActive)wNode.setAttribute('aria-current','step');
      wNode.title = 'חזרה משולבת משיעורים קודמים';
      wNode.addEventListener('click', function () { startLessonWarmup(lesson.id); });
      box.appendChild(wNode);

      const wConn = document.createElement('span');
      wConn.className = 'step-connector' + (wDone ? ' done' : '');
      wConn.setAttribute('aria-hidden', 'true');
      box.appendChild(wConn);
    }

    lesson.steps.forEach(function (st, idx) {
      const done = !!state.completedSteps[state.lessonId + ':' + idx];
      const node = document.createElement('button');
      node.className = 'step-node' + (!state.warmupActive && idx === state.stepIdx ? ' active' : '') + (done ? ' done' : '');
      const cleanLabel = st.label;
      node.innerHTML =
        '<span class="step-num">' + (done ? '✓' : (idx + 1)) + '</span>' +
        '<span>' + cleanLabel + '</span>';
      node.title = st.title;
      node.setAttribute('aria-label','שלב '+(idx+1)+' · '+cleanLabel+(done?' · הושלם':''));
      if(!state.warmupActive&&idx===state.stepIdx)node.setAttribute('aria-current','step');
      node.addEventListener('click', function () { goToLessonStep(state.lessonId, idx); });
      box.appendChild(node);

      if (idx < lesson.steps.length - 1) {
        const conn = document.createElement('span');
        conn.className = 'step-connector' + (done ? ' done' : '');
        conn.setAttribute('aria-hidden', 'true');
        box.appendChild(conn);
      }
    });
  }

  function firstMissing() {
    for (const lesson of NS.COURSE_LESSONS) {
      const idx = lesson.steps.findIndex(function (st, i) {
        return st.type !== 'graduation' && !state.completedSteps[lesson.id + ':' + i];
      });
      if (idx !== -1) return { lessonId: lesson.id, stepIdx: idx };
    }
    return null;
  }

  function markStepDone() {
    const review = $('lessonReview');
    if (review.childElementCount) review.hidden = false;
    state.completedSteps[state.lessonId + ':' + state.stepIdx] = true;
    const lesson = getCurrentLesson();
    if (lesson.steps.every(function (_, idx) { return !!state.completedSteps[state.lessonId + ':' + idx]; })) {
      state.completedLessons[state.lessonId] = true;
    }
    const nextBtn = $('btnNextStep');
    if (nextBtn) {
      nextBtn.classList.add('ready');
      nextBtn.textContent = state.stepIdx === lesson.steps.length - 1 ? 'לשיעור ' + (state.lessonId + 1) + ' ←' : 'המשך לשלב הבא ←';
    }
    NS.Storage.saveProgress(state);
    maybeAppendCoreCompleteBanner(review);
    updateHeaderProgress();
    renderStepPills();
  }

  function checkMission() {
    const st = getCurrentStep();
    const cs = state.step;
    if (state.warmupActive || !st.missionType || cs.missionDone) return;
    let passed = false;
    if (st.missionType === 'param_eq') passed = cs.params[st.missionParam] === st.missionTarget;
    else if (st.missionType === 'param_lt') passed = typeof cs.params[st.missionParam] === 'number' && cs.params[st.missionParam] < st.missionTarget;
    else if (st.missionType === 'param_gte') passed = typeof cs.params[st.missionParam] === 'number' && cs.params[st.missionParam] >= st.missionTarget;
    else if (st.missionType === 'scrub_near_x') passed = Math.abs(cs.currentX - st.missionTarget) <= (st.missionTolerance || 0.4);
    if (!passed) return;

    cs.missionDone = true;
    $('missionBanner').classList.add('done');
    $('missionStatus').textContent = '✓ בוצע!';
    $('missionStatus').className = 'badge badge-success';
    audio.playEarcon('success', 0);
    markStepDone();
  }

  function refreshPianoHits() {
    const cs = state.step;
    if (typeof cs.activePianoY === 'number' && cs.fnA) {
      const constant = cs.presetId === 'constant';
      cs.pianoHits = constant ? [] : NS.findHorizontalHits(cs.fnA, cs.activePianoY, X_MIN, X_MAX);
      const info = NS.yToNoteInfo(cs.activePianoY, cs.scaleMode);
      const el = $('coursePianoStatus');
      el.style.display = 'inline-flex';
      const txt = constant && cs.fnA(0) === cs.activePianoY ? 'כל ערך של x' : cs.pianoHits.length ? cs.pianoHits.map(function (p) { return NS.formatSignedLTR(p.x, 2); }).join(', ') : 'אין פתרון';
      el.innerHTML = '' + info.hebrew + ' (<bdi dir="ltr">y=' + NS.formatSignedLTR(cs.activePianoY, 0) + '</bdi>) · <bdi dir="ltr">x: ' + txt + '</bdi>';
    } else {
      cs.pianoHits = [];
      $('coursePianoStatus').style.display = 'none';
    }
  }

  function getReadoutFn() {
    const st = getCurrentStep();
    const cs = state.step;
    if (st.type === 'tune' && !cs.revealed) return cs.yourFn;
    return cs.fnA;
  }

  function updateReadout(x) {
    const cs = state.step;
    $('cTelSlopeWrap').hidden = cs.presetId === 'quadratic' || !!cs.fnB;
    $('cTelX').textContent = NS.formatSignedLTR(x, 2);
    const together = cs.fnA && cs.fnB && !state.warmupActive &&
      ['duet_listen','calculate'].includes(getCurrentStep().type);
    $('cTelNote').parentElement.hidden = !!together;
    if (together) {
      const value = fn => NS.formatSignedLTR(fn(x), 2);
      $('cTelYWrap').innerHTML = '<bdi dir="ltr" style="color:var(--curve-1)">f(x) = ' + value(cs.fnA) +
        '</bdi> · <bdi dir="ltr" style="color:var(--curve-2)">g(x) = ' + value(cs.fnB) + '</bdi>';
      return;
    }
    if (cs.verticalLine && !cs.fnA) {
      if (Math.abs(x - cs.verticalLine.x) <= 0.18) {
        $('cTelYWrap').innerHTML = 'ערך <bdi dir="ltr">y</bdi>: <strong id="cTelY">אינסוף ערכים</strong>';
        $('cTelNote').textContent = 'אקורד (אינו פונקציה)';
        $('cTelSlope').textContent = 'לא מוגדר';
      } else {
        $('cTelYWrap').innerHTML = 'ערך <bdi dir="ltr">y</bdi>: <strong id="cTelY">אין ערך</strong>';
        $('cTelNote').textContent = 'אינו פונקציה';
        $('cTelSlope').textContent = '—';
      }
      return;
    }
    const fn = getReadoutFn();
    if (!fn) {
      $('cTelYWrap').innerHTML = '<bdi dir="ltr">y = <strong id="cTelY">—</strong></bdi>';
      $('cTelNote').textContent = '—';
      $('cTelSlope').textContent = '—';
      return;
    }
    const y = fn(x);
    if (!NS.isFiniteReal(y)) {
      $('cTelYWrap').innerHTML = 'ערך <bdi dir="ltr">y</bdi>: <strong id="cTelY">לא מוגדר</strong>';
      $('cTelNote').textContent = 'שקט';
      $('cTelSlope').textContent = '—';
      return;
    }
    $('cTelYWrap').innerHTML = '<bdi dir="ltr">y = <strong id="cTelY">' + NS.formatSignedLTR(y, 2) + '</strong></bdi>';
    $('cTelNote').textContent = NS.viewportGainFactor(y) > 0 ? NS.yToNoteInfo(y, state.step.scaleMode).hebrew : 'מוגדר, מחוץ לטווח השמע';
    const dInfo = NS.analyzeDerivative(fn, x);
    if (fn === state.step.fnA && cs.presetId === 'wiggle' && x === 0) $('cTelSlope').textContent = 'אין נגזרת באפס';
    else if (dInfo.kind === 'corner') $('cTelSlope').textContent = 'שפיץ חד (אין שיפוע יחיד)';
    else if (dInfo.kind === 'jump' || dInfo.kind === 'undefined') $('cTelSlope').textContent = '—';
    else {
      const dir = dInfo.slope >= 0.005 ? '↗ חיובי' : dInfo.slope <= -0.005 ? '↘ שלילי' : 'אפס בקירוב';
      $('cTelSlope').innerHTML = dir + ' <span class="ltr-math">(' + NS.formatSignedLTR(dInfo.slope, 2) + ')</span>';
    }
  }

  function completedPlayback(st, cs) {
    if (state.warmupActive || !cs.traced) return false;
    if (st.type === 'explore_gallery') {
      cs.visited.add(cs.galleryIdx);
      const btn = $('stepControls').querySelectorAll('.gallery-btn')[cs.galleryIdx];
      if (btn) btn.classList.add('heard');
      if (cs.visited.size < st.items.length) return false;
    }
    if (st.predict) return false;
    if (st.type === 'calculate' || st.type === 'quiz' || st.type === 'sketch_quiz' || st.type === 'pairs' || st.type === 'tune' || st.type === 'build_linear' || st.type === 'final_exam') {
      return false;
    }
    if (st.missionText && !cs.missionDone) return false;
    return true;
  }

  function syncViewPanels() {
    $('courseView').classList.toggle('active', state.view === 'course');
    $('freeLabView').classList.toggle('active', state.view === 'free');
    if (state.view === 'course') document.querySelector('.player-row').appendChild(document.querySelector('.volume'));
    $('headerProgressWrap').style.visibility = state.view === 'course' ? 'visible' : 'hidden';
    $('btnToggleFreeLab').setAttribute('aria-current',state.view === 'free' ? 'page':'false');
    $('btnCourseTab').setAttribute('aria-current',state.view === 'course' ? 'page':'false');
    if(document.body.classList.contains('graph-only')) $('btnGraphFocus').click();
    window.scrollTo(0,0);
    setTimeout(function () {
      if (courseRenderer) courseRenderer.resize();
      if (NS.FreeLab) NS.FreeLab.resize();
    }, 20);
  }

  function openFreeLab(sub) {
    stopAllAudio();
    state.view = 'free';
    NS.FreeLab.setSubMode(sub || 'lab');
    syncViewPanels();
  }

  function buildRendererContext() {
    return {
      step: state.step,
      renderer: courseRenderer,
      nextStep: function () { goToLessonStep(state.lessonId, state.stepIdx + 1); },
      completedLessons: state.completedLessons,
      analytics: ensureAnalytics(),
      lastExamScore: state.lastExamScore,
      lastExamTotal: state.lastExamTotal,
      setExamResult: function (score, total) {
        state.lastExamScore = score;
        state.lastExamTotal = total;
        NS.Storage.saveProgress(state);
      },
      recordAssessment: recordAssessment,
      recordPrediction: recordPrediction,
      recordSelfExplain: recordSelfExplain,
      toggleScaffolds: toggleScaffolds,
      countAid,
      finishWarmup: finishWarmup,
      updateReadout: updateReadout,
      checkMission: checkMission,
      refreshPianoHits: refreshPianoHits,
      markStepDone: markStepDone,
      allActivitiesDone: function () { return !firstMissing() && state.lastExamTotal > 0; },
      resumeFirstMissing: function () {
        const next = firstMissing() || { lessonId: 8, stepIdx: NS.getLessonById(8).steps.findIndex(s => s.type === 'final_exam') };
        goToLessonStep(next.lessonId, next.stepIdx);
      },
      stopAllAudio: stopAllAudio,
      syncPlayLabels: syncPlayLabels,
      goToLessonStep: goToLessonStep,
      openFreeLab: openFreeLab
    };
  }

  function startLessonWarmup(lessonId) {
    const items = NS.getWarmupForLesson ? NS.getWarmupForLesson(lessonId) : [];
    if (!items.length) {
      goToLessonStep(lessonId, 0);
      return;
    }
    stopAllAudio();
    state.lessonId = lessonId;
    state.stepIdx = 0;
    state.warmupActive = true;
    const lesson = getCurrentLesson();
    const unit = NS.getUnitById(lesson.unitId);
    const cs = state.step;

    const card = $('lessonCard');
    if (card) card.style.setProperty('--unit-color', unit.color);

    const hw = $('stepHeaderWrap');
    if (hw) {
      hw.classList.remove('step-animate');
      void hw.offsetWidth;
      hw.classList.add('step-animate');
    }

    const hint = $('canvasDragHint');
    if (hint) hint.classList.add('hidden');

    Object.assign(cs, {
      currentX: X_MIN, displayX: X_MIN, traced: false, lastStepInt: -999, lastBeatInt: -999,
      layers: {}, answered: false, revealed: false, missionDone: false, userSketch: [],
      activePianoY: null, pianoHits: [], pinnedPoints: null, verticalLine: null, extraLines: null,
      verticalTriggered: false, hitPinnedSet: null, symTimer: null,
      presetId: null, params: {}, keyPoints: null, fnB: null, yourFn: null, intersections: [], galleryIdx: 0,
      predictionLocked: false, predictionRevealed: false, scaffoldsFaded: false, fadedLayerBackup: null,
      hintCountedThisStep: false, onSample: null, onAudioObserved: null, onAudioCompleted: null, warmupDuet: false
    });

    Studio.lesson(lesson,unit);
    $('lessonBadge').textContent = lesson.badge;
    $('lessonTitle').textContent = lesson.title;
    renderLessonObjectives(lesson, false);

    $('lessonCard').classList.remove('predicting', 'has-prediction', 'is-summary');
    $('lessonCard').dataset.step='warmup';
    $('lessonReview').replaceChildren();
    $('lessonReview').hidden = true;
    $('stepHeading').textContent = 'חזרה משולבת — לפני שמתחילים את שיעור ' + lesson.id;
    $('stepInstruction').textContent = 'פתרו שתי שאלות משיעורים קודמים. אפשר להיעזר בגרף ובנגינה.';
    $('coursePianoStatus').style.display = 'none';
    $('courseSketchBar').style.display = 'none';
    $('stageEqB').style.display = 'none';
    $('btnCoursePlayB').style.display = 'none';
    $('btnCoursePlayDuet').style.display = 'none';
    $('btnCourseReset').style.display = 'none';
    $('courseStage').style.display = 'block';
    $('courseReadout').style.display = 'none';
    $('missionBanner').style.display = 'none';

    const ctrl = $('stepControls');
    ctrl.innerHTML = '';
    if (NS.StepRenderers.warmup) {
      NS.StepRenderers.warmup({ items: items, lessonId }, ctrl, buildRendererContext());
    }

    $('btnPrevStep').disabled = (state.lessonId === 1);
    $('btnNextStep').style.display = 'inline-flex';
    $('btnNextStep').textContent = 'דילוג לשיעור ' + lesson.id + ' ←';
    $('btnNextStep').classList.remove('ready');

    renderStepPills();
    updateHeaderProgress();
    syncPlayLabels();
    if (window.scrollY > 80) window.scrollTo(0, 0);
    if(document.body.classList.contains('graph-only'))$('btnGraphFocus').click();
    setTimeout(function () { if (courseRenderer) courseRenderer.resize(); }, 20);
  }

  function finishWarmup(skipped) {
    if (!skipped) {
      if (!state.completedWarmups || typeof state.completedWarmups !== 'object') state.completedWarmups = {};
      state.completedWarmups[state.lessonId] = true;
      NS.Storage.saveProgress(state);
    }
    state.warmupActive = false;
    goToLessonStep(state.lessonId, 0);
  }

  function enterLesson(lessonId) {
    const items = NS.getWarmupForLesson ? NS.getWarmupForLesson(lessonId) : [];
    const done = state.completedWarmups && state.completedWarmups[lessonId];
    if (items.length > 0 && !done) {
      startLessonWarmup(lessonId);
    } else {
      goToLessonStep(lessonId, 0);
    }
  }

  function goToLessonStep(lessonId, stepIdx) {
    stopAllAudio();
    state.warmupActive = false;
    state.lessonId = lessonId;
    const lesson = getCurrentLesson();
    state.stepIdx = Math.max(0, Math.min(lesson.steps.length - 1, stepIdx));
    NS.Storage.saveProgress(state);

    const unit = NS.getUnitById(lesson.unitId);
    const st = getCurrentStep();
    const cs = state.step;
    const cfg = st.config || {};

    // Color-code the top edge & eyebrow by active unit
    const card = $('lessonCard');
    if (card) card.style.setProperty('--unit-color', unit.color);

    // Subtle re-trigger for step transition animation
    const hw = $('stepHeaderWrap');
    if (hw) {
      hw.classList.remove('step-animate');
      void hw.offsetWidth;
      hw.classList.add('step-animate');
    }

    const hint = $('canvasDragHint');
    if (hint) {
      const isBlindStep = ['sketch_quiz', 'pairs', 'build_linear'].includes(st.type);
      hint.classList.toggle('hidden', isBlindStep);
    }

    const nextBtn = $('btnNextStep');
    if (nextBtn) nextBtn.classList.toggle('ready', !!state.completedSteps[state.lessonId + ':' + state.stepIdx]);

    const baseLayers = Object.assign({ showKeyPoints: true, showSteps: false, showSignZones: false, showTangent: false, showPianoAxis: false }, cfg.layers || {});
    const hasFade = Array.isArray(st.fadeLayers) && st.fadeLayers.length > 0;
    const fadedLayers = Object.assign({}, baseLayers);
    if (hasFade) {
      st.fadeLayers.forEach(function (k) { fadedLayers[k] = false; });
    }

    Object.assign(cs, {
      currentX: X_MIN, displayX: X_MIN, traced: false, lastStepInt: -999, lastBeatInt: -999,
      answered: false, revealed: false, missionDone: false, userSketch: [],
      activePianoY: null, pianoHits: [], pinnedPoints: null, verticalLine: null, extraLines: null,
      verticalTriggered: false, hitPinnedSet: null, symTimer: null,
      presetId: null, params: {}, keyPoints: null, fnB: null, yourFn: null, intersections: [], galleryIdx: 0,
      scaleMode: cfg.scaleMode || 'continuous',
      playMode: cfg.playMode || 'continuous',
      layers: fadedLayers,
      fadedLayerBackup: hasFade ? baseLayers : null,
      scaffoldsFaded: hasFade || !!st.fadeTable,
      hintCountedThisStep: false,
      predictionLocked: false,
      predictionRevealed: false,
      onSample: null, onAudioObserved: null,
      onAudioCompleted: null,
      warmupDuet: false
    });

    audio.setScaleMode(cs.scaleMode);
    audio.setAnchorEnabled(!!cfg.anchor);
    audio.signTimbreEnabled = cfg.signTimbre !== false;
    audio.earconsEnabled = cfg.earcons !== false;
    audio.metronomeEnabled = !!cfg.metronome;

    Studio.lesson(lesson,unit);
    $('lessonBadge').textContent = lesson.badge;
    $('lessonTitle').textContent = lesson.title;
    renderLessonObjectives(lesson, false);
    card.dataset.step=st.type;
    card.classList.toggle('predicting', !!st.predict);
    card.classList.toggle('has-prediction', !!st.predict);
    card.classList.toggle('is-summary', st.type === 'graduation');
    if (st.predict) hideDragHint();
    const review = $('lessonReview');
    review.replaceChildren();
    review.hidden = true;

    $('stepHeading').textContent = st.title;
    $('stepInstruction').textContent = st.instruction;
    $('coursePianoStatus').style.display = 'none';
    $('courseSketchBar').style.display = st.type === 'sketch_quiz' ? 'flex' : 'none';
    $('stageEqB').style.display = 'none';
    $('btnCoursePlayB').style.display = 'none';
    $('btnCoursePlayDuet').style.display = 'none';
    $('btnCourseReset').style.display = 'none';
    $('courseStage').style.display = st.type === 'graduation' ? 'none' : 'block';
    $('courseReadout').style.display = (st.type === 'quiz' || st.type === 'sketch_quiz' || st.type === 'pairs' || st.type === 'final_exam') ? 'none' : 'flex';

    if (st.missionText) {
      $('missionBanner').style.display = st.predict ? 'none' : 'flex';
      $('missionText').textContent = 'משימה קצרה: ' + st.missionText;
      $('missionBanner').classList.remove('done');
      $('missionStatus').textContent = 'בביצוע';
      $('missionStatus').className = 'badge';
    } else {
      $('missionBanner').style.display = 'none';
    }

    const ctrl = $('stepControls');
    ctrl.innerHTML = '';
    const render = NS.StepRenderers[st.type];
    if (render) {
      render(st, ctrl, buildRendererContext());
    }

    const aid = NS.Scaffolds.activity(lesson.id, state.stepIdx);
    if (aid && st.type !== 'final_exam' && st.type !== 'graduation') {
      ctrl.prepend(NS.UI.createLearningAid(aid, countAid));
    }

    // Lesson-specific reflection, including on the final dashboard.
    if (Array.isArray(lesson.keyPoints) && lesson.keyPoints.length > 0 && state.stepIdx === lesson.steps.length - 1 && NS.UI.createExitTicket) {
      NS.Transfer.addInvitation(review, lesson.id);
      review.appendChild(NS.UI.createExitTicket(lesson, state.exitTickets && state.exitTickets[lesson.id], function (data) {
        return saveExitTicket(lesson.id, data);
      }));
      if (st.type === 'graduation') review.hidden = false;
    }

    $('btnPrevStep').disabled = (state.lessonId === 1 && state.stepIdx === 0);
    const isLast = (state.lessonId === NS.COURSE_LESSONS.length && state.stepIdx === lesson.steps.length - 1);
    $('btnNextStep').style.display = isLast || st.type === 'final_exam' ? 'none' : 'inline-flex';
    $('btnNextStep').textContent = !state.completedSteps[state.lessonId + ':' + state.stepIdx]
      ? 'דילוג לשלב הבא ←'
      : state.stepIdx === lesson.steps.length - 1 ? 'לשיעור ' + (state.lessonId + 1) + ' ←' : 'המשך לשלב הבא ←';

    renderStepPills();
    updateHeaderProgress();
    syncPlayLabels();
    if (window.scrollY > 80) window.scrollTo(0, 0);
    if(document.body.classList.contains('graph-only'))$('btnGraphFocus').click();
    setTimeout(function () { if (courseRenderer) courseRenderer.resize(); }, 20);
  }

  function closeMap(){
    if(!$('mapModal').classList.contains('open'))return;
    $('mapModal').classList.remove('open');
    document.querySelectorAll('body > main, .app-header').forEach(el=>el.inert=false);
    $('btnOpenMap').focus();
  }

  let mapFilter = 'all';

  function renderMapContent(focusFilterId) {
    const grid = $('mapUnitsGrid');
    grid.innerHTML = '';

    const coreStats = computeTrackStats(mapFilter === 'all' ? null : mapFilter);
    const toolbar = document.createElement('div');
    toolbar.className = 'map-filter-bar';

    const tabsWrap = document.createElement('div');
    tabsWrap.className = 'map-filter-tabs';
    const filters = [
      { id: 'all', label: 'הכל' },
      { id: 'grade8', label: 'כיתה ח׳' },
      { id: 'grade9', label: 'כיתה ט׳' }
    ];
    let btnToFocus = null;
    filters.forEach(function (f) {
      const tb = document.createElement('button');
      tb.type = 'button';
      tb.className = 'map-filter-btn' + (mapFilter === f.id ? ' active' : '');
      tb.setAttribute('aria-pressed', String(mapFilter === f.id));
      tb.textContent = f.label;
      tb.addEventListener('click', function () {
        mapFilter = f.id;
        renderMapContent(f.id);
      });
      if (focusFilterId === f.id) btnToFocus = tb;
      tabsWrap.appendChild(tb);
    });

    const pill = document.createElement('span');
    pill.className = 'badge badge-core-pct';
    pill.textContent = 'התקדמות · ' + coreStats.pct + '% (' + coreStats.doneLessons + '/' + coreStats.totalLessons + ')';

    toolbar.appendChild(tabsWrap);
    toolbar.appendChild(pill);
    grid.appendChild(toolbar);
    if (btnToFocus) btnToFocus.focus();

    NS.COURSE_UNITS.forEach(function (unit) {
      const unitLessons = NS.COURSE_LESSONS.filter(function (l) {
        if (l.unitId !== unit.id) return false;
        return mapFilter === 'all' || l.track === mapFilter;
      });
      if (!unitLessons.length) return;

      const box = document.createElement('div');
      box.className = 'unit-box';
      box.innerHTML = '<div class="unit-head"><span style="color:' + unit.color + '">' + unit.title + '</span><span class="badge">' + unit.grade + '</span></div>';
      unitLessons.forEach(function (les) {
        const done = !!state.completedLessons[les.id];
        const btn = document.createElement('button');
        btn.className = 'map-lesson-btn' + (les.id === state.lessonId ? ' current' : '') + (done ? ' completed' : '');
        btn.innerHTML =
          '<div style="display:flex;align-items:center;gap:10px">' +
          '<span class="map-lesson-status">' + (done ? '✓' : les.id) + '</span>' +
          '<div><div style="font-size:0.86rem;font-weight:700">' + les.title + '</div>' +
          '<div style="font-size:0.74rem;color:var(--text-muted)">' + les.subtitle + '</div></div></div>' +
          '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0">' +
          '<span class="badge ltr-math">' + les.badge + '</span></div>';
        btn.addEventListener('click', function () {
          closeMap();
          state.view = 'course';
          syncViewPanels();
          enterLesson(les.id);
        });
        box.appendChild(btn);
      });
      grid.appendChild(box);
    });
  }

  function openMapModal() {
    renderMapContent();
    stopAllAudio();
    $('mapModal').classList.add('open');
    document.querySelectorAll('body > main, .app-header').forEach(el=>el.inert=true);
    $('btnCloseMap').focus();
  }

  function applyBoardPreset(preset) {
    if (!preset) return;
    stopAllAudio();
    state.view = 'course';
    syncViewPanels();
    if (typeof preset.lessonId === 'number') {
      goToLessonStep(preset.lessonId, typeof preset.stepIdx === 'number' ? preset.stepIdx : 0);
    }
    const cs = state.step;
    Object.assign(cs, {
      pinnedPoints: null,
      verticalLine: null,
      extraLines: null,
      verticalTriggered: false,
      hitPinnedSet: new Set(),
      symTimer: null,
      activePianoY: null,
      pianoHits: [],
      keyPoints: null,
      fnB: null,
      intersections: [],
      currentX: X_MIN,
      displayX: X_MIN,
      traced: false
    });
    if (typeof preset.verticalLineX === 'number') {
      cs.presetId = 'vertical';
      cs.params = { x: preset.verticalLineX };
      cs.fnA = null;
      cs.verticalLine = {
        x: preset.verticalLineX,
        color: preset.color || '#22c55e',
        label: preset.label || ('x = ' + NS.formatSignedLTR(preset.verticalLineX, 0) + ' · אינו פונקציה')
      };
      $('stageEqA').innerHTML = '<bdi dir="ltr">x = ' + NS.formatSignedLTR(preset.verticalLineX, 0) + '</bdi> · אינו פונקציה';
    } else if (preset.presetId) {
      cs.presetId = preset.presetId;
      cs.params = Object.assign({}, preset.params || {});
      cs.fnA = NS.makePresetFn(cs.presetId, cs.params);
      cs.keyPoints = NS.findKeyPoints(cs.fnA, X_MIN, X_MAX);
      $('stageEqA').innerHTML = NS.formatPresetEquationHTML(cs.presetId, cs.params, 'f');
    }
    if (Array.isArray(preset.pinnedPoints)) cs.pinnedPoints = preset.pinnedPoints.slice();
    if (Array.isArray(preset.extraLines)) cs.extraLines = preset.extraLines.slice();
    updateReadout(X_MIN);
    syncPlayLabels();
  }

  function startCoursePlay(which) {
    if (!state.warmupActive && getCurrentStep().type === 'graduation') return;
    if (state.step.predictionLocked) {
      NS.UI.announce('בחרו קודם תחזית');
      return;
    }
    audio.ensureContext();
    if (state.step.isPlaying && state.step.playWhich === which) {
      stopAllAudio();
      state.step.paused=true;
      syncPlayLabels();
      return;
    }
    const resume=state.step.paused && state.step.playWhich===which;
    if(state.step.onAudioObserved)state.step.onAudioObserved();
    stopAllAudio();
    if(!resume) Object.assign(state.step,{currentX:X_MIN,displayX:X_MIN,verticalTriggered:false,hitPinnedSet:new Set()});
    Object.assign(state.step, { playWhich: which, lastStepInt: -999, lastBeatInt: -999, isPlaying: true });
    const stage = $('courseStage');
    if (stage) stage.classList.add('is-playing');
    syncPlayLabels();
  }

  function tickCourse(dt, now) {
    const st = getCurrentStep();
    const cs = state.step;
    let liveFreq = NS.C4_HZ;

    if (cs.isPlaying && st.type !== 'graduation') {
      const prevX = cs.currentX;
      cs.currentX += ((X_MAX - X_MIN) / 4.8) * dt;
      cs.traced = true;


      if (cs.currentX >= X_MAX) {
        if (cs.playMode === 'steps' && cs.lastStepInt < X_MAX) {
          const ey = cs.fnA ? cs.fnA(X_MAX) : NaN;
          cs.lastStepInt = X_MAX;
          cs.displayX = X_MAX;
          if (NS.isFiniteReal(ey) && NS.viewportGainFactor(ey) > 0) audio.playStepNote(ey, X_MAX, { duration: 0.42 });
        }
        cs.currentX = X_MAX;
        cs.displayX = X_MAX;
        cs.isPlaying = false;
        audio.stopAll();
        const stage = $('courseStage');
        if (stage) stage.classList.remove('is-playing');
        syncPlayLabels();
        if (typeof cs.onAudioCompleted === 'function') cs.onAudioCompleted();
        if (cs.onSample) cs.onSample(cs.playWhich);
        if (!state.warmupActive && !st.predict && completedPlayback(st, cs)) markStepDone();
      } else {
        const beatInt = Math.floor(cs.currentX);
        if (beatInt !== cs.lastBeatInt) { cs.lastBeatInt = beatInt; audio.playBeatPulse(beatInt); }

        const isDuetPlay = cs.playWhich === 'duet' || (!state.warmupActive && (st.type === 'duet_listen' || (st.type === 'calculate' && st.fnB))) || (((!state.warmupActive && st.duetQuiz) || (state.warmupActive && cs.warmupDuet)) && cs.playWhich === 'A');
        if (cs.verticalLine && !cs.fnA) {
          cs.displayX = cs.currentX;
          audio.updateVoice(0, { active: false });
          audio.updateVoice(1, { active: false });
          if (prevX < cs.verticalLine.x && cs.currentX >= cs.verticalLine.x) {
            audio.playVerticalChord(cs.verticalLine.x);
            courseRenderer.addRipple(cs.verticalLine.x, 0, cs.verticalLine.color || '#22c55e');
            cs.verticalTriggered = true;
          }
        } else if (isDuetPlay) {
          const yA = cs.fnA ? cs.fnA(cs.currentX) : NaN;
          const fnB = st.type === 'tune' ? cs.yourFn : cs.fnB;
          const yB = fnB ? fnB(cs.currentX) : NaN;
          audio.updateVoice(0, { active: NS.isFiniteReal(yA), y: yA, x: cs.currentX, timbre: 'warm', level: 0.45 });
          audio.updateVoice(1, { active: NS.isFiniteReal(yB), y: yB, x: cs.currentX, timbre: 'strings', level: 0.34 });
          if (NS.isFiniteReal(yA)) liveFreq = NS.yToFrequency(yA, cs.scaleMode);
          else if (NS.isFiniteReal(yB)) liveFreq = NS.yToFrequency(yB, cs.scaleMode);
          for (let i = 0; i < cs.intersections.length; i++) {
            if (prevX < cs.intersections[i].x && cs.currentX >= cs.intersections[i].x) {
              audio.playEarcon('intersection', cs.intersections[i].x);
              courseRenderer.addRipple(cs.intersections[i].x, cs.intersections[i].y, '#fb7185');
            }
          }
        } else if (cs.playWhich === 'B' || cs.playWhich === 'yours') {
          const fn = cs.playWhich === 'yours' ? cs.yourFn : cs.fnB;
          const y = fn ? fn(cs.currentX) : NaN;
          audio.updateVoice(0, { active: false });
          audio.updateVoice(1, { active: NS.isFiniteReal(y), y: y, x: cs.currentX, timbre: st.type === 'pairs' ? 'warm' : 'strings', level: st.type === 'pairs' ? 0.60 : 0.46 });
          if (NS.isFiniteReal(y)) liveFreq = NS.yToFrequency(y, cs.scaleMode);
        } else if (cs.playMode === 'steps' && cs.fnA) {
          audio.updateVoice(0, { active: false });
          const si = Math.floor(cs.currentX);
          cs.displayX = si;
          if (si !== cs.lastStepInt) {
            cs.lastStepInt = si;
            const sy = cs.fnA(si);
            if (NS.isFiniteReal(sy) && NS.viewportGainFactor(sy) > 0) {
              audio.playStepNote(sy, si, { duration: 0.42 });
              courseRenderer.addRipple(si, sy, 'var(--curve-1)');
            }
          }
        } else if (cs.fnA) {
          cs.displayX = cs.currentX;
          const yPrev = cs.fnA(prevX);
          const yCurr = cs.fnA(cs.currentX);
          const disc = NS.isDiscontinuous(cs.fnA, prevX, cs.currentX, yPrev, yCurr, 6.2);
          audio.setAnchorActive(true);
          audio.updateVoice(0, { active: !disc && NS.isFiniteReal(yCurr), y: yCurr, x: cs.currentX, timbre: 'warm' });
          if (NS.isFiniteReal(yCurr)) liveFreq = NS.yToFrequency(yCurr, cs.scaleMode);
          if ((state.warmupActive || st.type !== 'pairs') && !disc && NS.isFiniteReal(yPrev) && NS.isFiniteReal(yCurr)) {
            if ((yPrev < 0 && yCurr >= 0) || (yPrev > 0 && yCurr <= 0)) {
              audio.playEarcon('xIntercept', cs.currentX);
              courseRenderer.addRipple(cs.currentX, 0, '#22c55e');
            }
            if ((prevX < 0 && cs.currentX >= 0) || (prevX > 0 && cs.currentX <= 0)) {
              audio.playEarcon('yIntercept', 0);
              courseRenderer.addRipple(0, yCurr, '#38bdf8');
            }
            if (cs.keyPoints && cs.keyPoints.extrema) {
              for (let i = 0; i < cs.keyPoints.extrema.length; i++) {
                const ex = cs.keyPoints.extrema[i];
                if (prevX < ex.x && cs.currentX >= ex.x) {
                  audio.playEarcon('extremum', ex.x);
                  courseRenderer.addRipple(ex.x, ex.y, '#f97316');
                }
              }
            }
            if (Array.isArray(cs.pinnedPoints) && cs.pinnedPoints.length && cs.playWhich === 'A') {
              if (!cs.hitPinnedSet) cs.hitPinnedSet = new Set();
              for (let i = 0; i < cs.pinnedPoints.length; i++) {
                if (cs.hitPinnedSet.has(i)) continue;
                const pt = cs.pinnedPoints[i];
                if (pt && prevX < pt.x && cs.currentX >= pt.x && Math.abs(cs.fnA(pt.x) - pt.y) < 0.1) {
                  cs.hitPinnedSet.add(i);
                  if (NS.viewportGainFactor(pt.y) > 0) {
                    audio.playEarcon('intersection', pt.x);
                    courseRenderer.addRipple(pt.x, pt.y, pt.color || '#facc15');
                  }
                }
              }
            }
          }
        }
      }
      updateReadout(cs.playMode === 'steps' ? cs.displayX : cs.currentX);
    }

    if ((state.warmupActive || st.type !== 'graduation') && courseRenderer) {
      const isBlind = (state.warmupActive || st.type === 'quiz' || st.type === 'sketch_quiz' || st.type === 'pairs' || st.type === 'final_exam') && !cs.revealed;
      Studio.setTime((cs.currentX-X_MIN)/(X_MAX-X_MIN));
      if ($('btnGraphGrid').hidden !== isBlind) $('btnGraphGrid').hidden=isBlind;
      const sketch = isBlind && !state.warmupActive && st.type === 'sketch_quiz';
      courseRenderer.options.allowBlindSketch=sketch;
      $('courseStage').classList.toggle('sketching',sketch);
      $('courseStage').classList.toggle('blind',isBlind);
      $('courseStage').classList.toggle('piano-on',!!cs.layers.showPianoAxis && !isBlind && !cs.predictionLocked);
      courseRenderer.render({
        showGrid: Studio.grid,
        restingPoint: state.lessonId===1 && state.stepIdx===0 && !cs.traced && !cs.predictionRevealed && !state.warmupActive,
        constantGuide: cs.presetId==='constant' && cs.params && !state.warmupActive?cs.params.c:null,
        blindMode: isBlind,
        blindSubtitle: (!state.warmupActive && st.type === 'pairs') ? 'האזינו ל-A ול-B והשוו ביניהם' : undefined,
        fnA: (!state.warmupActive && st.type === 'tune') ? (cs.revealed ? cs.fnA : null) : ((cs.revealed || !isBlind) ? cs.fnA : null),
        fnB: (!state.warmupActive && st.type === 'tune') ? cs.yourFn : ((cs.revealed || !isBlind) ? cs.fnB : null),
        keyPoints: isBlind ? null : cs.keyPoints,
        intersections: isBlind || (st.predict && !cs.predictionRevealed) ? null : cs.intersections,
        pinnedPoints: isBlind ? null : cs.pinnedPoints,
        verticalLine: isBlind ? null : cs.verticalLine,
        extraLines: isBlind ? null : cs.extraLines,
        overlayKey: [state.lessonId, state.stepIdx, cs.galleryIdx, cs.revealed ? 1 : 0, cs.verticalLine ? cs.verticalLine.x : '', cs.pinnedPoints ? cs.pinnedPoints.length : 0, cs.extraLines ? cs.extraLines.length : 0].join('|'),
        currentX: cs.currentX,
        displayX: cs.displayX,
        stepSnap: cs.playMode === 'steps',
        isPlaying: cs.isPlaying,
        traced: cs.traced,
        liveFreq: liveFreq,
        time: now,
        userSketch: (!state.warmupActive && st.type === 'sketch_quiz') ? cs.userSketch : null,
        revealFull: cs.revealed || cs.predictionLocked || (!isBlind && !cs.traced),
        showFullPreview: cs.revealed || !isBlind,
        showSteps: !isBlind && !cs.predictionLocked && cs.layers.showSteps,
        showSignZones: !isBlind && !cs.predictionLocked && cs.layers.showSignZones,
        showTangent: !isBlind && cs.layers.showTangent,
        showKeyPoints: !isBlind && !cs.predictionLocked && cs.layers.showKeyPoints,
        showPianoAxis: !isBlind && !cs.predictionLocked && cs.layers.showPianoAxis,
        scaleMode: cs.scaleMode,
        activePianoY: cs.activePianoY,
        pianoHits: cs.pianoHits
      });
    }
  }

  function tick(now) {
    const dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0.016;
    lastFrame = now;
    if (state.view === 'course') tickCourse(dt, now);
    else if (NS.FreeLab) NS.FreeLab.tick(dt);
    requestAnimationFrame(tick);
  }

  function init() {
    Studio.init();
    courseRenderer = new NS.GraphRenderer($('courseCanvas'), {
      allowBlindSketch: true,
      onSketchStart: function (x, y) { state.step.userSketch = [{ x: x, y: y }]; },
      onSketchMove: function (x, y) { state.step.userSketch.push({ x: x, y: y }); },
      onPianoKeyClick: function (yInt) {
        audio.ensureContext();
        state.step.activePianoY = state.step.activePianoY === yInt ? null : yInt;
        if (state.step.activePianoY !== null) audio.playStepNote(yInt, 0, { duration: 0.45, ignoreViewport: true });
        refreshPianoHits();
      },
      onScrubStart: function (x) {
        const st = getCurrentStep();
        const cs = state.step;
        if (cs.predictionLocked) return;
        if ((state.warmupActive || st.type === 'quiz' || st.type === 'pairs' || st.type === 'final_exam') && !cs.revealed) return;
        if (typeof cs.onAudioObserved === 'function') cs.onAudioObserved();
        hideDragHint();
        audio.ensureContext();
        stopAllAudio();
        cs.currentX = x; cs.displayX = x; cs.traced = true;

        const isDuetScrub = (!state.warmupActive && (st.type === 'duet_listen' || (st.type === 'calculate' && st.fnB))) || (((!state.warmupActive && (st.duetQuiz || st.type === 'tune')) || (state.warmupActive && cs.warmupDuet)) && cs.revealed);
        if (cs.verticalLine && !cs.fnA) {
          audio.updateVoice(0, { active: false });
          audio.updateVoice(1, { active: false });
          if (Math.abs(x - cs.verticalLine.x) <= 0.25) {
            audio.playVerticalChord(cs.verticalLine.x);
            courseRenderer.addRipple(cs.verticalLine.x, 0, cs.verticalLine.color || '#22c55e');
            cs.verticalTriggered = true;
          }
        } else if (isDuetScrub) {
          const fnB = (!state.warmupActive && st.type === 'tune') ? cs.yourFn : cs.fnB;
          const yA = cs.fnA ? cs.fnA(x) : NaN;
          const yB = fnB ? fnB(x) : NaN;
          audio.updateVoice(0, { active: NS.isFiniteReal(yA), y: yA, x: x, timbre: 'warm', level: 0.45 });
          audio.updateVoice(1, { active: NS.isFiniteReal(yB), y: yB, x: x, timbre: 'strings', level: 0.34 });
        } else if (!state.warmupActive && st.type === 'tune' && !cs.revealed) {
          const yYours = cs.yourFn ? cs.yourFn(x) : NaN;
          audio.updateVoice(0, { active: false });
          audio.updateVoice(1, { active: NS.isFiniteReal(yYours), y: yYours, x: x, timbre: 'strings', level: 0.46 });
        } else if (cs.fnA) {
          audio.setAnchorActive(true);
          const y = cs.fnA(x);
          audio.updateVoice(0, { active: NS.isFiniteReal(y), y: y, x: x, timbre: 'warm' });
        }
        updateReadout(x);
        checkMission();
      },
      onScrubMove: function (x) {
        const st = getCurrentStep();
        const cs = state.step;
        if (cs.predictionLocked) return;
        if ((state.warmupActive || st.type === 'quiz' || st.type === 'pairs' || st.type === 'final_exam') && !cs.revealed) return;
        const prevX = cs.currentX;
        cs.currentX = x; cs.displayX = x; cs.traced = true;

        const isDuetScrub = (!state.warmupActive && (st.type === 'duet_listen' || (st.type === 'calculate' && st.fnB))) || (((!state.warmupActive && (st.duetQuiz || st.type === 'tune')) || (state.warmupActive && cs.warmupDuet)) && cs.revealed);
        if (cs.verticalLine && !cs.fnA) {
          audio.updateVoice(0, { active: false });
          audio.updateVoice(1, { active: false });
          if ((prevX < cs.verticalLine.x && x >= cs.verticalLine.x) || (prevX > cs.verticalLine.x && x <= cs.verticalLine.x)) {
            audio.playVerticalChord(cs.verticalLine.x);
            courseRenderer.addRipple(cs.verticalLine.x, 0, cs.verticalLine.color || '#22c55e');
            cs.verticalTriggered = true;
          }
        } else if (isDuetScrub) {
          const fnB = (!state.warmupActive && st.type === 'tune') ? cs.yourFn : cs.fnB;
          const yA = cs.fnA ? cs.fnA(x) : NaN;
          const yB = fnB ? fnB(x) : NaN;
          const prevYA = cs.fnA ? cs.fnA(prevX) : NaN;
          const prevYB = fnB ? fnB(prevX) : NaN;
          const discA = cs.fnA ? NS.isDiscontinuous(cs.fnA, prevX, x, prevYA, yA, 6.2) : false;
          const discB = fnB ? NS.isDiscontinuous(fnB, prevX, x, prevYB, yB, 6.2) : false;
          audio.updateVoice(0, { active: !discA && NS.isFiniteReal(yA), y: yA, x: x, timbre: 'warm', level: 0.45 });
          audio.updateVoice(1, { active: !discB && NS.isFiniteReal(yB), y: yB, x: x, timbre: 'strings', level: 0.34 });
          for (let i = 0; i < cs.intersections.length; i++) {
            const ix = cs.intersections[i].x;
            if ((prevX < ix && x >= ix) || (prevX > ix && x <= ix)) {
              audio.playEarcon('intersection', ix);
              courseRenderer.addRipple(ix, cs.intersections[i].y, '#fb7185');
            }
          }
        } else if (st.type === 'tune' && !cs.revealed) {
          const prevY = cs.yourFn ? cs.yourFn(prevX) : NaN;
          const y = cs.yourFn ? cs.yourFn(x) : NaN;
          const disc = cs.yourFn ? NS.isDiscontinuous(cs.yourFn, prevX, x, prevY, y, 6.2) : false;
          audio.updateVoice(0, { active: false });
          audio.updateVoice(1, { active: !disc && NS.isFiniteReal(y), y: y, x: x, timbre: 'strings', level: 0.46 });
        } else if (cs.fnA) {
          const prevY = cs.fnA(prevX);
          const y = cs.fnA(x);
          const disc = NS.isDiscontinuous(cs.fnA, prevX, x, prevY, y, 6.2);
          audio.setAnchorActive(true);
          audio.updateVoice(0, { active: !disc && NS.isFiniteReal(y), y: y, x: x, timbre: 'warm' });
          if (!disc && NS.isFiniteReal(prevY) && NS.isFiniteReal(y)) {
            if ((prevY < 0 && y >= 0) || (prevY > 0 && y <= 0)) {
              audio.playEarcon('xIntercept', x);
              courseRenderer.addRipple(x, 0, '#22c55e');
            }
            if ((prevX < 0 && x >= 0) || (prevX > 0 && x <= 0)) {
              audio.playEarcon('yIntercept', 0);
              courseRenderer.addRipple(0, y, '#38bdf8');
            }
            if (cs.keyPoints && cs.keyPoints.extrema) {
              for (let i = 0; i < cs.keyPoints.extrema.length; i++) {
                const ex = cs.keyPoints.extrema[i];
                if ((prevX < ex.x && x >= ex.x) || (prevX > ex.x && x <= ex.x)) {
                  audio.playEarcon('extremum', ex.x);
                  courseRenderer.addRipple(ex.x, ex.y, '#f97316');
                }
              }
            }
          }
        }
        updateReadout(x);
        checkMission();
      },
      onScrubEnd: function () { audio.stopAll(); }
    });

    new ResizeObserver(()=>courseRenderer.resize()).observe($('courseCanvas').parentElement);
    $('btnOpenMap').addEventListener('click', openMapModal);
    $('btnCloseMap').addEventListener('click', closeMap);
    $('mapModal').addEventListener('click', function (e) { if (e.target === $('mapModal')) closeMap(); });
    $('btnResetProgress').addEventListener('click', function () {
      if (!window.confirm('למחוק את ההתקדמות, התרגול ללא שמע וכרטיסי היציאה בדפדפן הזה?')) return;
      NS.Transfer.reset();
      Object.assign(state, NS.Storage.resetProgress());
      closeMap();
      state.view='course'; syncViewPanels();
      goToLessonStep(1, 0);
    });
    $('btnToggleFreeLab').addEventListener('click', function () {
      if (state.view === 'course') openFreeLab('lab');
      else NS.FreeLab.setSubMode('lab');
    });
    $('btnCourseTab').addEventListener('click', function () {
      if(state.view==='free')$('btnBackToCourse').click();
      else window.scrollTo(0,0);
    });
    $('btnBackToCourse').addEventListener('click', function () {
      stopAllAudio(); state.view = 'course'; syncViewPanels();
      const cfg=(state.warmupActive?state.step.warmupItems[state.step.warmupIdx]:getCurrentStep()).config||{};
      audio.setScaleMode(state.step.scaleMode);
      audio.setAnchorEnabled(!!cfg.anchor);
      audio.earconsEnabled=cfg.earcons!==false;
      audio.metronomeEnabled=!!cfg.metronome;
      audio.signTimbreEnabled=cfg.signTimbre!==false;
    });
    $('btnThemeToggle').addEventListener('click', function () {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      NS.Storage.saveTheme(next);
    });

    $('btnCoursePlay').addEventListener('click', function () {
      const st = getCurrentStep();
      const duet = !state.warmupActive && (st.type === 'duet_listen' || (st.type === 'calculate' && st.fnB));
      startCoursePlay(duet ? 'duet' : 'A');
    });
    $('btnCoursePlayB').addEventListener('click', function () {
      startCoursePlay(getCurrentStep().type === 'tune' ? 'yours' : 'B');
    });
    $('btnCoursePlayDuet').addEventListener('click', function () { startCoursePlay('duet'); });
    $('btnCourseReset').addEventListener('click', function () {
      stopAllAudio();
      state.step.currentX = X_MIN; state.step.displayX = X_MIN; state.step.traced = false;
      state.step.verticalTriggered = false;
      state.step.hitPinnedSet = new Set();
      updateReadout(X_MIN);
    });
    $('btnCourseClearSketch').addEventListener('click', function () { state.step.userSketch = []; });

    $('btnPrevStep').addEventListener('click', function () {
      if (state.warmupActive) {
        if (state.lessonId > 1) {
          const prev = NS.getLessonById(state.lessonId - 1);
          goToLessonStep(prev.id, prev.steps.length - 1);
        }
        return;
      }
      if (state.stepIdx > 0) goToLessonStep(state.lessonId, state.stepIdx - 1);
      else if (state.lessonId > 1) {
        const prev = NS.getLessonById(state.lessonId - 1);
        goToLessonStep(prev.id, prev.steps.length - 1);
      }
    });
    $('btnNextStep').addEventListener('click', function () {
      if (state.warmupActive) {
        finishWarmup(true);
        return;
      }
      const lesson = getCurrentLesson();
      if (state.stepIdx < lesson.steps.length - 1) goToLessonStep(state.lessonId, state.stepIdx + 1);
      else if (state.lessonId < NS.COURSE_LESSONS.length) enterLesson(state.lessonId + 1);
    });

    const objBtn = $('btnToggleObjectives');
    if (objBtn) {
      const closeObjectives = () => {
        if (objBtn.getAttribute('aria-expanded')==='true') objBtn.click();
      };
      document.addEventListener('pointerdown',e=>{if(!e.target.closest('.objectives-bar'))closeObjectives()});
      document.addEventListener('focusin',e=>{if(!e.target.closest('.objectives-bar'))closeObjectives()});
      objBtn.addEventListener('keydown',e=>{if(e.key==='Escape')closeObjectives()});
      objBtn.addEventListener('click', function () {
        const bar = $('lessonObjectivesBar');
        state.objectivesCollapsed = !state.objectivesCollapsed;
        bar.classList.toggle('collapsed', state.objectivesCollapsed);
        objBtn.setAttribute('aria-expanded', state.objectivesCollapsed ? 'false' : 'true');
      });
    }

    window.addEventListener('hashchange', function () {
      if (!window.location.hash) return;
      const qs = new URLSearchParams(window.location.hash.slice(1));
      const l = parseInt(qs.get('lesson'), 10);
      const s = parseInt(qs.get('step'), 10);
      if (l >= 1 && l <= NS.COURSE_LESSONS.length) {
        state.view = 'course';
        syncViewPanels();
        if (qs.has('step')) goToLessonStep(l, s >= 0 ? s : 0);
        else enterLesson(l);
      }
    });

    window.addEventListener('keydown', function (e) {
      if (document.querySelector('dialog[open]') || e.defaultPrevented) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Escape') {
        closeMap();
        return;
      }
      if ($('mapModal').classList.contains('open')) return;
      if (e.code === 'Space' && e.target.closest('button, a, summary')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (state.view === 'course') $('btnCoursePlay').click();
        else if (NS.FreeLab) NS.FreeLab.togglePlayback();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        if (state.view === 'free') {
          if (NS.FreeLab && NS.FreeLab.stepBy) {
            e.preventDefault();
            NS.FreeLab.stepBy(dir);
          }
          return;
        }
        const st = getCurrentStep();
        const cs = state.step;
        if (cs.predictionLocked) return;
        if (!state.warmupActive && st.type === 'graduation') return;
        const isBlind = (state.warmupActive || st.type === 'quiz' || st.type === 'sketch_quiz' || st.type === 'pairs' || st.type === 'final_exam') && !cs.revealed;
        if (isBlind) return;
        if (typeof cs.onAudioObserved === 'function') cs.onAudioObserved();
        e.preventDefault();
        hideDragHint();
        audio.ensureContext();
        stopAllAudio();
        const prevKeyX = cs.currentX;
        const stepSize = cs.playMode === 'steps' ? 1 : 0.5;
        const nextX = NS.clamp(Math.round((cs.currentX + dir * stepSize) * 100) / 100, X_MIN, X_MAX);
        cs.currentX = nextX;
        cs.displayX = nextX;
        cs.traced = true;
        const isDuet = (!state.warmupActive && (st.type === 'duet_listen' || (st.type === 'calculate' && st.fnB))) || (((!state.warmupActive && (st.duetQuiz || st.type === 'tune')) || (state.warmupActive && cs.warmupDuet)) && cs.revealed);
        if (cs.verticalLine && !cs.fnA) {
          if ((prevKeyX < cs.verticalLine.x && nextX >= cs.verticalLine.x) ||
              (prevKeyX > cs.verticalLine.x && nextX <= cs.verticalLine.x) ||
              Math.abs(nextX - cs.verticalLine.x) <= 0.1) {
            audio.playVerticalChord(cs.verticalLine.x);
            courseRenderer.addRipple(cs.verticalLine.x, 0, cs.verticalLine.color || '#22c55e');
            cs.verticalTriggered = true;
          }
        } else if (isDuet) {
          const yA = cs.fnA ? cs.fnA(nextX) : NaN;
          const fnB = (!state.warmupActive && st.type === 'tune') ? cs.yourFn : cs.fnB;
          const yB = fnB ? fnB(nextX) : NaN;
          if (NS.isFiniteReal(yA) && NS.viewportGainFactor(yA) > 0) audio.playStepNote(yA, nextX, { duration: 0.34, voice: 0 });
          if (NS.isFiniteReal(yB) && NS.viewportGainFactor(yB) > 0) audio.playStepNote(yB, nextX, { duration: 0.34, voice: 1 });
        } else if (!state.warmupActive && st.type === 'tune' && !cs.revealed) {
          const yYours = cs.yourFn ? cs.yourFn(nextX) : NaN;
          if (NS.isFiniteReal(yYours) && NS.viewportGainFactor(yYours) > 0) audio.playStepNote(yYours, nextX, { duration: 0.34, voice: 1 });
        } else if (cs.fnA) {
          const y = cs.fnA(nextX);
          if (NS.isFiniteReal(y) && NS.viewportGainFactor(y) > 0) audio.playStepNote(y, nextX, { duration: 0.34, voice: 0 });
        }
        updateReadout(nextX);
        checkMission();
      }
    });

    window.addEventListener('resize', function () {
      if (courseRenderer) courseRenderer.resize();
      if (NS.FreeLab) NS.FreeLab.resize();
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopAllAudio();
    });

    applyTheme(NS.Storage.loadTheme());
    const loaded = NS.Storage.loadProgress(NS.COURSE_LESSONS.length);
    const hasExplicitHashStep = loaded.hasExplicitHashStep;
    delete loaded.hasExplicitHashStep;
    Object.assign(state, loaded);
    NS.FreeLab.init();
    NS.Transfer.init(stopAllAudio, function () { return state.lessonId; });
    if (!hasExplicitHashStep && state.stepIdx === 0) enterLesson(state.lessonId);
    else goToLessonStep(state.lessonId, state.stepIdx);
    requestAnimationFrame(tick);
  }

  NS.CourseApp = {
    applyBoardPreset: applyBoardPreset,
    goToLessonStep: goToLessonStep,
    enterLesson: enterLesson,
    computeTrackStats: computeTrackStats,
    getState: function () { return state; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
