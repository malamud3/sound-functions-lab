(function (root) {
  'use strict';

  const NS = (root.SoundMath = root.SoundMath || {});
  const $ = NS.UI.$;
  const X_MIN = -6;
  const X_MAX = 6;

  const labState = {
    presetId: 'linear_inc',
    params: Object.assign({}, NS.getPresetById('linear_inc').defaultParams),
    fn: null,
    keyPoints: null,
    currentX: X_MIN,
    displayX: X_MIN,
    isPlaying: false,
    traced: false,
    playMode: 'continuous',
    scaleMode: 'continuous',
    lastStepInt: -999,
    lastBeatInt: -999,
    activePianoY: null,
    pianoHits: [],
    metronomeEnabled: false,
    anchorEnabled: false,
    layers: { showKeyPoints: true, showSteps: false, showSignZones: false, showTangent: false, showPianoAxis: false }
  };

  const reelState = {
    playlistId: 'juniorHigh',
    index: 0,
    fn: null,
    currentX: X_MIN,
    isPlaying: false,
    pauseTimer: 0
  };

  let activeSub = 'lab'; // 'lab' | 'reel'
  let freeRenderer = null;
  let freeReelRenderer = null;

  function syncPlayLabels() {
    const fp = $('btnFreePlay');
    if (fp) fp.textContent = labState.isPlaying ? '⏸ השהה' : '▶ נגן';
    const rp = $('btnFreeReelPlay');
    if (rp) rp.textContent = reelState.isPlaying ? '⏸ השהה מסע' : '▶ התחל מסע רציף';
  }

  function stop() {
    labState.isPlaying = false;
    reelState.isPlaying = false;
    reelState.pauseTimer = 0;
    syncPlayLabels();
  }

  function resize() {
    if (freeRenderer) freeRenderer.resize();
    if (freeReelRenderer) freeReelRenderer.resize();
  }

  function syncAudioToLab() {
    const timbreEl = $('freeTimbre');
    NS.audio.setScaleMode(labState.scaleMode);
    if (timbreEl) NS.audio.setPrimaryTimbre(timbreEl.value);
    NS.audio.setAnchorEnabled(labState.anchorEnabled);
    NS.audio.metronomeEnabled = labState.metronomeEnabled;
    NS.audio.signTimbreEnabled = true;
    NS.audio.earconsEnabled = true;
    document.querySelectorAll('[data-freeaudio]').forEach(function (btn) {
      const key = btn.dataset.freeaudio;
      if (key === 'metronome') btn.classList.toggle('active', labState.metronomeEnabled);
      else if (key === 'anchor') btn.classList.toggle('active', labState.anchorEnabled);
    });
  }

  function updateFreeReadout(x) {
    const el = $('freeReadout');
    if (!el || !labState.fn) return;
    const yNow = labState.fn(x);
    el.innerHTML =
      '<bdi dir="ltr">x = ' + NS.formatSignedLTR(x, 2) +
      ' · y = ' + (NS.isFiniteReal(yNow) ? NS.formatSignedLTR(yNow, 2) : '—') + '</bdi>';
  }

  function refreshLabPianoHits() {
    if (typeof labState.activePianoY === 'number' && labState.fn) {
      labState.pianoHits = NS.findHorizontalHits(labState.fn, labState.activePianoY, X_MIN, X_MAX);
    } else {
      labState.pianoHits = [];
    }
  }

  function triggerPointEarcons(prevX, currX, prevY, currY) {
    if (NS.isFiniteReal(prevY) && NS.isFiniteReal(currY)) {
      if ((prevY < 0 && currY >= 0) || (prevY > 0 && currY <= 0)) {
        NS.audio.playEarcon('xIntercept', currX);
        if (freeRenderer) freeRenderer.addRipple(currX, 0, '#22c55e');
      }
      if ((prevX < 0 && currX >= 0) || (prevX > 0 && currX <= 0)) {
        NS.audio.playEarcon('yIntercept', 0);
        if (freeRenderer) freeRenderer.addRipple(0, currY, '#38bdf8');
      }
    }
    if (labState.keyPoints && labState.keyPoints.extrema) {
      for (let i = 0; i < labState.keyPoints.extrema.length; i++) {
        const ex = labState.keyPoints.extrema[i];
        if ((prevX < ex.x && currX >= ex.x) || (prevX > ex.x && currX <= ex.x)) {
          NS.audio.playEarcon('extremum', ex.x);
          if (freeRenderer) freeRenderer.addRipple(ex.x, ex.y, '#f97316');
        }
      }
    }
  }

  function rebuildLab() {
    labState.fn = NS.makePresetFn(labState.presetId, labState.params);
    labState.keyPoints = NS.findKeyPoints(labState.fn, X_MIN, X_MAX);
    refreshLabPianoHits();
    $('freeFnName').textContent = NS.getPresetById(labState.presetId).name;
    $('freeEqDisplay').innerHTML = NS.formatPresetEquationHTML(labState.presetId, labState.params, 'f');
    updateFreeReadout(labState.displayX);

    const sBox = $('freeSliders');
    const cBox = $('freeCustomBox');
    sBox.innerHTML = '';

    if (labState.presetId === 'custom') {
      sBox.style.display = 'none';
      cBox.style.display = 'flex';
      $('freeCustomInput').value = labState.params.expr || '0.5*x^2 - 2';
      $('freeCustomError').textContent = '';
      return;
    }

    sBox.style.display = 'flex';
    cBox.style.display = 'none';
    NS.getPresetById(labState.presetId).sliders.forEach(function (sl) {
      const row = NS.UI.createSliderRow(labState.presetId, sl.key, labState.params, function () {
        labState.fn = NS.makePresetFn(labState.presetId, labState.params);
        labState.keyPoints = NS.findKeyPoints(labState.fn, X_MIN, X_MAX);
        refreshLabPianoHits();
        $('freeEqDisplay').innerHTML = NS.formatPresetEquationHTML(labState.presetId, labState.params, 'f');
        updateFreeReadout(labState.displayX);
      });
      if (row) sBox.appendChild(row);
    });
  }

  function renderPresetList() {
    const box = $('freePresetList');
    box.innerHTML = '';
    const list = document.createElement('div');
    list.className = 'preset-list';
    NS.PRESETS.forEach(function (p) {
      const b = document.createElement('button');
      b.className = 'preset-btn' + (p.id === labState.presetId ? ' active' : '');
      b.innerHTML = '<span class="preset-name">' + p.name + '</span><span class="preset-eq-mini ltr-math">' + p.shortLabel + '</span>';
      b.addEventListener('click', function () {
        stop();
        NS.audio.stopAll();
        labState.presetId = p.id;
        labState.params = Object.assign({}, p.defaultParams);
        labState.currentX = X_MIN;
        labState.displayX = X_MIN;
        labState.traced = false;
        labState.activePianoY = null;
        labState.pianoHits = [];
        list.querySelectorAll('.preset-btn').forEach(function (el) { el.classList.remove('active'); });
        b.classList.add('active');
        rebuildLab();
      });
      list.appendChild(b);
    });
    box.appendChild(list);
  }

  function applyCustomExpression() {
    const raw = $('freeCustomInput').value;
    const res = NS.parseCustomExpression(raw);
    if (!res.ok) {
      $('freeCustomError').textContent = res.error;
      return;
    }
    $('freeCustomError').textContent = '';
    labState.params.expr = raw;
    rebuildLab();
  }

  function loadReel(idx) {
    const pl = NS.REEL_PLAYLISTS[reelState.playlistId];
    reelState.index = ((idx % pl.items.length) + pl.items.length) % pl.items.length;
    const item = pl.items[reelState.index];
    reelState.fn = NS.makePresetFn(item.presetId, item.params);
    reelState.currentX = X_MIN;
    reelState.pauseTimer = 0;
    $('freeReelSubtitle').textContent = pl.subtitle;
    $('freeReelCaption').textContent = (reelState.index + 1) + '/' + pl.items.length + ' · ' + item.caption;
    $('freeReelEq').innerHTML = NS.formatPresetEquationHTML(item.presetId, item.params, 'f');

    const dots = $('freeReelDots');
    dots.innerHTML = '';
    pl.items.forEach(function (it, i) {
      const b = document.createElement('button');
      b.className = 'reel-dot' + (i === reelState.index ? ' active' : '');
      b.textContent = (i + 1) + '. ' + NS.getPresetById(it.presetId).name;
      b.addEventListener('click', function () {
        NS.audio.ensureContext();
        loadReel(i);
        reelState.isPlaying = true;
        syncPlayLabels();
      });
      dots.appendChild(b);
    });
  }

  function setSubMode(sub) {
    stop();
    NS.audio.stopAll();
    activeSub = sub === 'reel' ? 'reel' : 'lab';
    $('freeSubLab').style.display = activeSub === 'lab' ? 'grid' : 'none';
    $('freeSubReel').style.display = activeSub === 'reel' ? 'block' : 'none';
    $('btnFreeModeLab').classList.toggle('active', activeSub === 'lab');
    $('btnFreeModeReel').classList.toggle('active', activeSub === 'reel');
    if (activeSub === 'lab') {
      syncAudioToLab();
    } else {
      NS.audio.setAnchorEnabled(false);
      NS.audio.metronomeEnabled = false;
      NS.audio.setScaleMode('continuous');
    }
    setTimeout(resize, 20);
  }

  function togglePlayback() {
    NS.audio.ensureContext();
    if (activeSub === 'lab') {
      if (labState.isPlaying) {
        stop();
        NS.audio.stopAll();
      } else {
        if (labState.currentX >= X_MAX - 0.05) {
          labState.currentX = X_MIN;
          labState.displayX = X_MIN;
          labState.lastStepInt = -999;
          labState.lastBeatInt = -999;
        }
        labState.isPlaying = true;
        syncPlayLabels();
      }
    } else {
      if (reelState.isPlaying) {
        stop();
        NS.audio.stopAll();
      } else {
        if (reelState.currentX >= X_MAX - 0.05) reelState.currentX = X_MIN;
        reelState.isPlaying = true;
        syncPlayLabels();
      }
    }
  }

  function tick(dt) {
    if (activeSub === 'lab' && freeRenderer) {
      if (labState.isPlaying) {
        const prevX = labState.currentX;
        labState.currentX += ((X_MAX - X_MIN) / 5.0) * dt;
        labState.traced = true;
        if (labState.currentX >= X_MAX) {
          if (labState.playMode === 'steps' && labState.lastStepInt < X_MAX) {
            const ey = labState.fn ? labState.fn(X_MAX) : NaN;
            labState.lastStepInt = X_MAX;
            labState.displayX = X_MAX;
            if (NS.isFiniteReal(ey) && NS.viewportGainFactor(ey) > 0) {
              NS.audio.playStepNote(ey, X_MAX, { duration: 0.4 });
              if (freeRenderer) freeRenderer.addRipple(X_MAX, ey, 'var(--curve-1)');
            }
          }
          labState.currentX = X_MAX;
          labState.displayX = X_MAX;
          labState.isPlaying = false;
          NS.audio.stopAll();
          syncPlayLabels();
        } else {
          const bi = Math.floor(labState.currentX);
          if (bi !== labState.lastBeatInt) {
            labState.lastBeatInt = bi;
            NS.audio.playBeatPulse(bi);
          }
          if (labState.playMode === 'steps') {
            NS.audio.updateVoice(0, { active: false });
            labState.displayX = bi;
            if (bi !== labState.lastStepInt) {
              labState.lastStepInt = bi;
              const sy = labState.fn(bi);
              if (NS.isFiniteReal(sy) && NS.viewportGainFactor(sy) > 0) {
                NS.audio.playStepNote(sy, bi, { duration: 0.4 });
                if (freeRenderer) freeRenderer.addRipple(bi, sy, 'var(--curve-1)');
              }
            }
          } else {
            labState.displayX = labState.currentX;
            const yPrev = labState.fn(prevX);
            const yCurr = labState.fn(labState.currentX);
            const disc = NS.isDiscontinuous(labState.fn, prevX, labState.currentX, yPrev, yCurr, 6.2);
            NS.audio.setAnchorActive(true);
            NS.audio.updateVoice(0, {
              active: !disc && NS.isFiniteReal(yCurr),
              y: yCurr,
              x: labState.currentX,
              timbre: NS.audio.primaryTimbre
            });
            if (!disc) triggerPointEarcons(prevX, labState.currentX, yPrev, yCurr);
          }
        }
        updateFreeReadout(labState.displayX);
      }

      freeRenderer.render({
        fnA: labState.fn,
        keyPoints: labState.keyPoints,
        currentX: labState.currentX,
        displayX: labState.displayX,
        stepSnap: labState.playMode === 'steps',
        isPlaying: labState.isPlaying,
        traced: labState.traced,
        showSteps: labState.layers.showSteps,
        showSignZones: labState.layers.showSignZones,
        showTangent: labState.layers.showTangent,
        showKeyPoints: labState.layers.showKeyPoints,
        showPianoAxis: labState.layers.showPianoAxis,
        scaleMode: labState.scaleMode,
        activePianoY: labState.activePianoY,
        pianoHits: labState.pianoHits
      });
    } else if (activeSub === 'reel' && freeReelRenderer) {
      const item = NS.REEL_PLAYLISTS[reelState.playlistId].items[reelState.index];
      if (reelState.isPlaying) {
        if (reelState.pauseTimer > 0) {
          reelState.pauseTimer -= dt;
          if (reelState.pauseTimer <= 0) loadReel(reelState.index + 1);
        } else {
          const prevX = reelState.currentX;
          reelState.currentX += ((X_MAX - X_MIN) / (item.duration || 4.2)) * dt;
          if (reelState.currentX >= X_MAX) {
            reelState.currentX = X_MAX;
            NS.audio.stopAll();
            reelState.pauseTimer = 0.85;
          } else {
            const yp = reelState.fn(prevX);
            const yc = reelState.fn(reelState.currentX);
            const disc = NS.isDiscontinuous(reelState.fn, prevX, reelState.currentX, yp, yc, 6.2);
            NS.audio.updateVoice(0, {
              active: !disc && NS.isFiniteReal(yc),
              y: yc,
              x: reelState.currentX,
              timbre: 'warm',
              level: 0.62,
              forceScaleMode: 'continuous'
            });
          }
        }
      }

      freeReelRenderer.render({
        fnA: reelState.fn,
        currentX: reelState.currentX,
        isPlaying: reelState.isPlaying,
        showGrid: false,
        showFullPreview: false,
        showScanline: false,
        reelOverlay: { title: 'איזו פונקציה נשמעת הכי טוב?' }
      });
    }
  }

  function init() {
    freeRenderer = new NS.GraphRenderer($('freeCanvas'), {
      onPianoKeyClick: function (yInt) {
        NS.audio.ensureContext();
        labState.activePianoY = labState.activePianoY === yInt ? null : yInt;
        if (labState.activePianoY !== null) {
          NS.audio.playStepNote(yInt, 0, { duration: 0.45, ignoreViewport: true });
          labState.pianoHits = NS.findHorizontalHits(labState.fn, yInt, X_MIN, X_MAX);
        } else {
          labState.pianoHits = [];
        }
      },
      onScrubStart: function (x) {
        NS.audio.ensureContext();
        stop();
        labState.currentX = x;
        labState.displayX = x;
        labState.traced = true;
        const y = labState.fn(x);
        NS.audio.setAnchorActive(true);
        NS.audio.updateVoice(0, { active: NS.isFiniteReal(y), y: y, x: x, timbre: NS.audio.primaryTimbre });
        updateFreeReadout(x);
      },
      onScrubMove: function (x) {
        const prevX = labState.currentX;
        const prevY = labState.fn(prevX);
        labState.currentX = x;
        labState.displayX = x;
        labState.traced = true;
        const y = labState.fn(x);
        const disc = NS.isDiscontinuous(labState.fn, prevX, x, prevY, y, 6.2);
        NS.audio.setAnchorActive(true);
        NS.audio.updateVoice(0, { active: !disc && NS.isFiniteReal(y), y: y, x: x, timbre: NS.audio.primaryTimbre });
        if (!disc) triggerPointEarcons(prevX, x, prevY, y);
        updateFreeReadout(x);
      },
      onScrubEnd: function () { NS.audio.stopAll(); }
    });

    freeReelRenderer = new NS.GraphRenderer($('freeReelCanvas'), { topPadding: 72 });

    $('btnFreeModeLab').addEventListener('click', function () { setSubMode('lab'); });
    $('btnFreeModeReel').addEventListener('click', function () { setSubMode('reel'); });
    $('freeScaleMode').addEventListener('change', function (e) {
      labState.scaleMode = e.target.value;
      NS.audio.setScaleMode(e.target.value);
    });
    $('freeTimbre').addEventListener('change', function (e) {
      NS.audio.setPrimaryTimbre(e.target.value);
    });
    $('btnFreePlay').addEventListener('click', togglePlayback);
    $('btnFreeSummary').addEventListener('click', function () {
      stop();
      NS.audio.stopAll();
      NS.audio.ensureContext();
      NS.audio.playThreeNoteSummary(labState.fn, [-4, 0, 4]);
    });

    document.querySelectorAll('[data-freeplay]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        labState.playMode = btn.dataset.freeplay;
        labState.lastStepInt = -999;
        document.querySelectorAll('[data-freeplay]').forEach(function (el) { el.classList.toggle('active', el === btn); });
      });
    });

    document.querySelectorAll('[data-freelayer]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const key = btn.dataset.freelayer;
        labState.layers[key] = !labState.layers[key];
        btn.classList.toggle('active', labState.layers[key]);
        if (key === 'showPianoAxis' && !labState.layers[key]) {
          labState.activePianoY = null;
          labState.pianoHits = [];
        }
        setTimeout(resize, 10);
      });
    });

    document.querySelectorAll('[data-freeaudio]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const key = btn.dataset.freeaudio;
        if (key === 'metronome') {
          labState.metronomeEnabled = !labState.metronomeEnabled;
          NS.audio.metronomeEnabled = labState.metronomeEnabled;
          btn.classList.toggle('active', labState.metronomeEnabled);
        } else if (key === 'anchor') {
          labState.anchorEnabled = !labState.anchorEnabled;
          NS.audio.setAnchorEnabled(labState.anchorEnabled);
          btn.classList.toggle('active', labState.anchorEnabled);
        }
      });
    });

    $('btnFreeApplyCustom').addEventListener('click', applyCustomExpression);
    $('freeCustomInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') applyCustomExpression();
    });

    document.querySelectorAll('[data-freepl]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        stop();
        NS.audio.stopAll();
        reelState.playlistId = btn.dataset.freepl;
        document.querySelectorAll('[data-freepl]').forEach(function (el) { el.classList.toggle('active', el === btn); });
        loadReel(0);
      });
    });

    $('btnFreeReelPlay').addEventListener('click', togglePlayback);
    $('btnFreeReelPrev').addEventListener('click', function () {
      NS.audio.ensureContext();
      loadReel(reelState.index - 1);
      reelState.isPlaying = true;
      syncPlayLabels();
    });
    $('btnFreeReelNext').addEventListener('click', function () {
      NS.audio.ensureContext();
      loadReel(reelState.index + 1);
      reelState.isPlaying = true;
      syncPlayLabels();
    });

    renderPresetList();
    rebuildLab();
    loadReel(0);
  }

  function stepBy(dir) {
    if (activeSub !== 'lab' || !labState.fn) return;
    NS.audio.ensureContext();
    stop();
    NS.audio.stopAll();
    const stepSize = labState.playMode === 'steps' ? 1 : 0.5;
    const nextX = NS.clamp(Math.round((labState.currentX + dir * stepSize) * 100) / 100, X_MIN, X_MAX);
    labState.currentX = nextX;
    labState.displayX = nextX;
    labState.traced = true;
    const y = labState.fn(nextX);
    if (NS.isFiniteReal(y) && NS.viewportGainFactor(y) > 0) {
      NS.audio.playStepNote(y, nextX, { duration: 0.34, voice: 0 });
    }
    updateFreeReadout(nextX);
  }

  NS.FreeLab = {
    init: init,
    setSubMode: setSubMode,
    stop: stop,
    resize: resize,
    tick: tick,
    togglePlayback: togglePlayback,
    stepBy: stepBy
  };
})(typeof window !== 'undefined' ? window : globalThis);
