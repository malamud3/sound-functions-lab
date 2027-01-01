(function (root) {
  'use strict';

  const NS = (root.SoundMath = root.SoundMath || {});

  function createVoice(ctx, masterGain, defaultTimbre) {
    const osc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    const gain = ctx.createGain();

    osc.type = 'triangle';
    subOsc.type = 'sine';
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    filter.Q.value = 1.2;

    subGain.gain.value = 0;
    gain.gain.value = 0;

    osc.connect(filter);
    subOsc.connect(subGain);
    subGain.connect(filter);

    if (panner) {
      filter.connect(panner);
      panner.connect(gain);
    } else {
      filter.connect(gain);
    }
    gain.connect(masterGain);

    osc.start();
    subOsc.start();

    return {
      osc: osc,
      subOsc: subOsc,
      subGain: subGain,
      filter: filter,
      panner: panner,
      gain: gain,
      timbre: null, // Let applyTimbre initialize both waveform and filter on first use.
      active: false,
      currentFreq: NS.C4_HZ
    };
  }

  function applyTimbre(voice, timbre) {
    if (voice.timbre === timbre) return;
    voice.timbre = timbre;
    if (timbre === 'warm') {
      voice.osc.type = 'triangle';
      voice.filter.Q.value = 1.0;
    } else if (timbre === 'marimba') {
      voice.osc.type = 'sine';
      voice.filter.Q.value = 0.7;
    } else if (timbre === 'strings') {
      voice.osc.type = 'sawtooth';
      voice.filter.Q.value = 1.8;
    } else {
      voice.osc.type = 'triangle';
      voice.filter.Q.value = 1.0;
    }
  }

  function AudioEngine() {
    this.ctx = null;
    this.masterGain = null;
    this.voices = [];
    this.anchorOsc = null;
    this.anchorGain = null;
    this.muted = false;
    this.volume = 0.55;
    this.anchorEnabled = false;
    this.earconsEnabled = true;
    this.signTimbreEnabled = true;
    this.metronomeEnabled = false;
    this.scaleMode = 'continuous'; // 'continuous' | 'major' | 'pentatonic'
    this.primaryTimbre = 'warm';
    this.secondaryTimbre = 'strings';
    this.lastEarconTimes = {};
    this.summaryTimers = [];
    this._activeChords = [];
    this.initialized = false;
  }

  AudioEngine.prototype.ensureContext = function () {
    if (this.initialized && this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      return true;
    }
    const AudioCtx = root.AudioContext || root.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume * 0.45;
      // Gentle compressor to keep dual voices and earcons balanced
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      this.masterGain.connect(comp);
      comp.connect(this.ctx.destination);

      this.voices = [
        createVoice(this.ctx, this.masterGain, this.primaryTimbre),
        createVoice(this.ctx, this.masterGain, this.secondaryTimbre)
      ];

      // Subtle anchor drone at y = 0 (C4)
      this.anchorOsc = this.ctx.createOscillator();
      this.anchorGain = this.ctx.createGain();
      this.anchorOsc.type = 'sine';
      this.anchorOsc.frequency.value = NS.C4_HZ;
      this.anchorGain.gain.value = 0;
      this.anchorOsc.connect(this.anchorGain);
      this.anchorGain.connect(this.masterGain);
      this.anchorOsc.start();

      this.initialized = true;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      return true;
    } catch (e) {
      return false;
    }
  };

  AudioEngine.prototype.setVolume = function (val) {
    this.volume = NS.clamp(val, 0, 1);
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.45, this.ctx.currentTime, 0.02);
    }
  };

  AudioEngine.prototype.setMuted = function (muted) {
    this.muted = !!muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.45, this.ctx.currentTime, 0.02);
    }
  };

  AudioEngine.prototype.setPrimaryTimbre = function (timbre) {
    this.primaryTimbre = timbre;
    if (this.voices[0]) applyTimbre(this.voices[0], timbre);
  };

  AudioEngine.prototype.setSecondaryTimbre = function (timbre) {
    this.secondaryTimbre = timbre;
    if (this.voices[1]) applyTimbre(this.voices[1], timbre);
  };

  AudioEngine.prototype.setScaleMode = function (mode) {
    this.scaleMode = (mode === 'major' || mode === 'pentatonic') ? mode : 'continuous';
  };

  AudioEngine.prototype.setAnchorEnabled = function (enabled) {
    this.anchorEnabled = !!enabled;
    if (!this.ctx || !this.anchorGain) return;
    if (!this.anchorEnabled) {
      this.anchorGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    }
  };

  AudioEngine.prototype.setAnchorActive = function (isPlaying) {
    if (!this.ctx || !this.anchorGain) return;
    const target = this.anchorEnabled && isPlaying && !this.muted ? 0.075 : 0;
    this.anchorGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
  };

  AudioEngine.prototype.updateVoice = function (idx, opts) {
    if (!this.ctx || !this.voices[idx]) return;
    const voice = this.voices[idx];
    const now = this.ctx.currentTime;
    const vpGain = opts.ignoreViewport ? 1 : NS.viewportGainFactor(opts.y);
    const active = !!opts.active && NS.isFiniteReal(opts.y) && vpGain > 0;

    if (!active) {
      voice.gain.gain.setTargetAtTime(0, now, 0.018);
      voice.subGain.gain.setTargetAtTime(0, now, 0.018);
      voice.active = false;
      return;
    }

    if (opts.timbre) applyTimbre(voice, opts.timbre);

    const scaleToUse = opts.forceScaleMode || this.scaleMode;
    const freq = NS.yToFrequency(opts.y, scaleToUse);
    const tc = voice.active ? (scaleToUse === 'continuous' ? 0.012 : 0.008) : 0.002;
    voice.osc.frequency.setTargetAtTime(freq, now, tc);
    voice.subOsc.frequency.setTargetAtTime(freq * 0.5, now, tc);
    voice.currentFreq = freq;

    if (voice.panner && NS.isFiniteReal(opts.x)) {
      const pan = NS.clamp(opts.x / 6, -0.82, 0.82);
      voice.panner.pan.setTargetAtTime(pan, now, 0.02);
    }

    // Separate pitch contour from y-sign with Fletcher-Munson laptop speaker compensation:
    // y >= 0 -> bright open filter, no sub-octave
    // y < 0  -> warmer cutoff (1050 Hz for clarity on small speakers) + subtle sub-octave + mild loudness boost
    const isNegative = opts.y < 0;
    let bassBoost = 1;
    if (this.signTimbreEnabled) {
      const baseCut = voice.timbre === 'strings' ? 2100 : voice.timbre === 'marimba' ? 2600 : 2800;
      const targetCut = isNegative ? 1050 : baseCut;
      voice.filter.frequency.setTargetAtTime(targetCut, now, 0.025);
      voice.subGain.gain.setTargetAtTime(isNegative ? 0.32 : 0, now, 0.025);
      if (isNegative) {
        bassBoost = 1 + Math.min(0.42, Math.max(0, -opts.y) * 0.085);
      }
    } else {
      voice.filter.frequency.setTargetAtTime(voice.timbre === 'strings' ? 1800 : 2600, now, 0.025);
      voice.subGain.gain.setTargetAtTime(0, now, 0.025);
    }

    const baseLevel = typeof opts.level === 'number' ? opts.level : (voice.timbre === 'strings' ? 0.42 : 0.60);
    const levelScale = Math.min(0.95, baseLevel * bassBoost * vpGain);
    voice.gain.gain.setTargetAtTime(levelScale, now, voice.active ? 0.015 : 0.02);
    voice.active = true;
  };

  /**
   * Short plucked marimba/bell note for discrete delta-x = 1 step mode & piano axis keys.
   */
  AudioEngine.prototype.playStepNote = function (y, x, opts) {
    if (!this.ensureContext() || this.muted || !NS.isFiniteReal(y)) return;
    const o = opts || {};
    const vpGain = o.ignoreViewport ? 1 : NS.viewportGainFactor(y);
    if (vpGain <= 0) return;

    const now = o.when ?? this.ctx.currentTime;
    const scaleToUse = o.forceScaleMode || this.scaleMode;
    const freq = NS.yToFrequency(y, scaleToUse);
    const duration = typeof o.duration === 'number' ? o.duration : 0.36;
    const useBass = this.signTimbreEnabled && o.signTimbre !== false && y < 0;
    const bassBoost = useBass ? (1 + Math.min(0.35, Math.max(0, -y) * 0.075)) : 1;

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const overtoneGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    const panner = typeof this.ctx.createStereoPanner === 'function' ? this.ctx.createStereoPanner() : null;

    const isSecondary = o.voice === 1;
    osc.type = isSecondary ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(useBass ? freq * 0.5 : freq * 2, now);
    overtoneGain.gain.setValueAtTime(useBass ? 0.28 : 0.14, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(useBass ? 1120 : 2800, now);

    const peak = Math.min(0.75, (isSecondary ? 0.32 : 0.45) * bassBoost * vpGain);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);
    if (panner) {
      panner.pan.setValueAtTime(NS.clamp((x || 0) / 6, -0.8, 0.8), now);
      filter.connect(panner);
      panner.connect(gain);
    } else {
      filter.connect(gain);
    }
    gain.connect(o.destination || this.masterGain);

    // A fast pitch drag should sound like one changing note.
    if(o.linePreview) {
      this.previewGain=gain;
      osc.onended=()=>{if(this.previewGain===gain)this.previewGain=null;};
    }
    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.04);
    overtone.stop(now + duration + 0.04);
  };

  // Use the audio clock for the notes. A slow display frame must not move the beat.
  AudioEngine.prototype.playStepSequence = function (beats, seconds, onBeat, onEnd) {
    if (this.stopSequence) this.stopSequence();
    const audible = !this.muted && this.volume > 0 && this.ensureContext();
    const clock = audible ? () => this.ctx.currentTime : () => performance.now() / 1000;
    const start = clock() + 0.025;
    const bus = audible && this.ctx.createGain();
    if (bus) {
      bus.connect(this.masterGain);
      beats.forEach(({x, y}, i) => this.playStepNote(y, x, {
        when: start + i * seconds, duration: seconds * 0.8,
        // Crossing zero must not change the instrument or gain in a slope comparison.
        destination: bus, forceScaleMode: 'continuous', signTimbre: false
      }));
    }
    let frame, last = -1;
    const update = () => {
      const i = Math.floor((clock() - start) / seconds);
      if (i >= beats.length) return this.stopSequence(true);
      if (i >= 0 && i !== last) {
        last = i;
        onBeat(beats[i], audible);
      }
      frame = requestAnimationFrame(update);
    };
    this.stopSequence = (completed = false) => {
      cancelAnimationFrame(frame);
      this.stopSequence = null;
      if (bus) {
        bus.gain.linearRampToValueAtTime(0, clock() + 0.012);
        setTimeout(() => bus.disconnect(), 40);
      }
      onEnd(completed);
    };
    frame = requestAnimationFrame(update);
  };

  /**
   * Soft Dalcroze metronome pulse per integer Δx = 1, accented downbeat at x = 0.
   */
  AudioEngine.prototype.playBeatPulse = function (xInt) {
    if (!this.metronomeEnabled || !this.ensureContext() || this.muted) return;
    const now = this.ctx.currentTime;
    const isOrigin = xInt === 0;
    const panner = typeof this.ctx.createStereoPanner === 'function' ? this.ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(NS.clamp((xInt || 0) / 6, -0.75, 0.75), now);
      panner.connect(this.masterGain);
    }
    const dest = panner || this.masterGain;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isOrigin ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isOrigin ? 680 : 1350, now);
    osc.frequency.exponentialRampToValueAtTime(isOrigin ? 340 : 750, now + (isOrigin ? 0.045 : 0.022));
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(isOrigin ? 0.15 : 0.08, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (isOrigin ? 0.055 : 0.026));
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.065);
  };

  /**
   * Short muted soft tick when a sample point in the 3-note summary is undefined.
   */
  AudioEngine.prototype.playUndefinedTick = function (x) {
    if (!this.ensureContext() || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.05, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  };

  /**
   * 3-note melodic contour summary: plays f(-4) -> f(0) -> f(4) quickly.
   */
  AudioEngine.prototype.playThreeNoteSummary = function (fn, xs, onStep) {
    if (!this.ensureContext() || this.muted || typeof fn !== 'function') return;
    const self = this;
    this.clearSummaryTimers();
    const points = Array.isArray(xs) ? xs : [-4, 0, 4];
    points.forEach(function (x, i) {
      const id = setTimeout(function () {
        const y = fn(x);
        if (onStep) onStep(x, y, i);
        if (NS.isFiniteReal(y) && NS.viewportGainFactor(y) > 0) {
          self.playStepNote(y, x, { duration: 0.36 });
        } else {
          self.playUndefinedTick(x);
        }
      }, i * 270);
      self.summaryTimers.push(id);
    });
  };

  AudioEngine.prototype.clearSummaryTimers = function () {
    for (let i = 0; i < this.summaryTimers.length; i++) {
      clearTimeout(this.summaryTimers[i]);
    }
    this.summaryTimers = [];
  };

  /**
   * Subtle auditory landmarks (Earcons) for key mathematical points.
   */
  AudioEngine.prototype.playEarcon = function (kind, x) {
    if (!this.earconsEnabled || !this.ensureContext() || this.muted) return;
    const nowMs = Date.now();
    const minCooldown = kind === 'intersection' ? 280 : 180;
    if (this.lastEarconTimes[kind] && nowMs - this.lastEarconTimes[kind] < minCooldown) return;
    this.lastEarconTimes[kind] = nowMs;

    const now = this.ctx.currentTime;
    const panner = typeof this.ctx.createStereoPanner === 'function' ? this.ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(NS.clamp((x || 0) / 6, -0.75, 0.75), now);
      panner.connect(this.masterGain);
    }
    const dest = panner || this.masterGain;

    if (kind === 'xIntercept') {
      // Crystalline high ping at y = 0 crossing
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1046.5, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (kind === 'yIntercept') {
      // Soft wood-block tick at x = 0
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.045);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.16, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.07);
    } else if (kind === 'extremum') {
      // Warm harmonic fifth shimmer
      [659.25, 987.77].forEach(function (f) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.12, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.36);
      }, this);
    } else if (kind === 'intersection') {
      // Bright unison bell chime for f(x) = g(x)
      [523.25, 1046.5, 1567.98].forEach(function (f, i) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.16 / (i + 1), now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.45);
      }, this);
    } else if (kind === 'success') {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        const t = now + i * 0.075;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.18, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.4);
      }, this);
    }
  };

  /**
   * Brief (0.42s) dissonant 5-voice cluster at y = -4, -2, 0, 2, 4 panned to x.
   * Acoustically illustrates why a vertical line x = c violates the function definition.
   */
  AudioEngine.prototype.playVerticalChord = function (x) {
    if (this.muted || this.volume <= 0 || !this.ensureContext() || !this.ctx || !this.masterGain) return;
    const self = this;
    const now = this.ctx.currentTime;
    const duration = 0.42;
    const ys = [-4, -2, 0, 2, 4];
    const filter = this.ctx.createBiquadFilter();
    const chordGain = this.ctx.createGain();
    const panner = typeof this.ctx.createStereoPanner === 'function' ? this.ctx.createStereoPanner() : null;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1650, now);
    filter.Q.setValueAtTime(1.1, now);

    // Smooth click-free attack/release envelope
    chordGain.gain.setValueAtTime(0.0001, now);
    chordGain.gain.linearRampToValueAtTime(0.28, now + 0.02);
    chordGain.gain.exponentialRampToValueAtTime(0.16, now + 0.16);
    chordGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    filter.connect(chordGain);
    if (panner) {
      panner.pan.setValueAtTime(NS.clamp((NS.isFiniteReal(x) ? x : 0) / 6, -0.82, 0.82), now);
      chordGain.connect(panner);
      panner.connect(this.masterGain);
    } else {
      chordGain.connect(this.masterGain);
    }

    const oscs = [];
    for (let i = 0; i < ys.length; i++) {
      const osc = this.ctx.createOscillator();
      const voiceGain = this.ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sawtooth';
      // Each output uses the same pitch as the corresponding graph point.
      osc.frequency.setValueAtTime(NS.yToFrequency(ys[i], 'continuous'), now);
      voiceGain.gain.setValueAtTime(i % 2 === 0 ? 0.28 : 0.16, now);

      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.03);
      oscs.push({ osc: osc, gain: voiceGain });
    }

    const handle = {
      oscs: oscs,
      gain: chordGain,
      filter: filter,
      panner: panner,
      cleaned: false
    };

    function cleanupChord() {
      if (handle.cleaned) return;
      handle.cleaned = true;
      try {
        for (let i = 0; i < handle.oscs.length; i++) {
          handle.oscs[i].osc.disconnect();
          handle.oscs[i].gain.disconnect();
        }
        handle.filter.disconnect();
        handle.gain.disconnect();
        if (handle.panner) handle.panner.disconnect();
      } catch (e) {}
      const idx = self._activeChords.indexOf(handle);
      if (idx !== -1) self._activeChords.splice(idx, 1);
    }

    handle.cleanup = cleanupChord;
    this._activeChords.push(handle);
    oscs[oscs.length - 1].osc.onended = cleanupChord;
  };

  AudioEngine.prototype.stopAll = function () {
    if (this.stopSequence) this.stopSequence();
    this.clearSummaryTimers();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if(this.previewGain) {
      const level=this.previewGain.gain;
      if(level.cancelAndHoldAtTime) level.cancelAndHoldAtTime(now);
      else {
        const current=level.value;
        level.cancelScheduledValues(now);
        level.setValueAtTime(current,now);
      }
      level.linearRampToValueAtTime(0,now+0.012);
      this.previewGain=null;
    }
    for (let i = 0; i < this.voices.length; i++) {
      const v = this.voices[i];
      v.gain.gain.cancelScheduledValues(now);
      v.gain.gain.setTargetAtTime(0, now, 0.015);
      v.subGain.gain.cancelScheduledValues(now);
      v.subGain.gain.setTargetAtTime(0, now, 0.015);
      v.active = false;
    }
    if (this._activeChords && this._activeChords.length) {
      const chords = this._activeChords.slice();
      this._activeChords = [];
      for (let i = 0; i < chords.length; i++) {
        const ch = chords[i];
        try {
          ch.gain.gain.cancelScheduledValues(now);
          ch.gain.gain.setTargetAtTime(0, now, 0.008);
          for (let j = 0; j < ch.oscs.length; j++) {
            try { ch.oscs[j].osc.stop(now + 0.02); } catch (e) {}
          }
        } catch (e) {}
        if (ch.cleanup) ch.cleanup();
      }
    }
    if (this.anchorGain) {
      this.anchorGain.gain.cancelScheduledValues(now);
      this.anchorGain.gain.setTargetAtTime(0, now, 0.02);
    }
  };

  NS.AudioEngine = AudioEngine;
  NS.audio = new AudioEngine();
})(typeof window !== 'undefined' ? window : globalThis);
