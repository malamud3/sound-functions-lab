(function (root) {
  'use strict';

  const NS = (root.SoundMath = root.SoundMath || {});

  // Soft Boomwhackers-inspired pitch colors keyed by semitone pitch class (0 = C ... 11 = B)
  const PITCH_CLASS_COLORS = [
    '#ef4444', // C - דו
    '#dc2626',
    '#f97316', // D - רה
    '#fb923c',
    '#eab308', // E - מי
    '#22c55e', // F - פה
    '#16a34a',
    '#14b8a6', // G - סול
    '#0d9488',
    '#3b82f6', // A - לה
    '#6366f1',
    '#a855f7'  // B - סי
  ];

  function getCssVar(name, fallback) {
    try {
      const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return val || fallback;
    } catch (e) {
      return fallback;
    }
  }

  function GraphRenderer(canvas, options) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.options = Object.assign({
      xMin: -6,
      xMax: 6,
      yMin: -6,
      yMax: 6,
      padding: 40,
      onScrubStart: null,
      onScrubMove: null,
      onScrubEnd: null,
      onPianoKeyClick: null,
      allowBlindSketch: false,
      onSketchStart: null,
      onSketchMove: null,
      onSketchEnd: null
    }, options || {});

    this.width = 640;
    this.height = 420;
    this.dpr = 1;
    this.isPointerDown = false;
    this.isSketching = false;
    this.pianoAxisVisible = false;
    this.lastBlindMode = false;
    this.ripples = [];

    this._bindEvents();
    this.resize();
  }

  GraphRenderer.prototype._getLeftPad = function () {
    return this.pianoAxisVisible || this.referenceC4 ? 68 : this.options.padding;
  };

  GraphRenderer.prototype._bindEvents = function () {
    const self = this;

    function getWorldFromEvent(e) {
      const rect = self.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const padL = self._getLeftPad();
      const padR = self.options.padding;
      const padT = typeof self.options.topPadding === 'number' ? self.options.topPadding : self.options.padding;
      const padB = self.options.padding;
      const plotW = Math.max(rect.width - padL - padR, 1);
      const plotH = Math.max(rect.height - padT - padB, 1);
      const rx = NS.clamp((px - padL) / plotW, 0, 1);
      const ry = NS.clamp((py - padT) / plotH, 0, 1);
      return {
        px: px,
        py: py,
        x: self.options.xMin + rx * (self.options.xMax - self.options.xMin),
        y: self.options.yMax - ry * (self.options.yMax - self.options.yMin)
      };
    }

    // On a horizontal line, a vertical drag changes its height. Keep horizontal
    // scrubbing available for comparing different inputs at the same pitch.
    function setPitch(pt,force) {
      const drag=self.pitchDrag;
      const divisions=drag.keys?1:2;
      const value=NS.clamp(Math.round(pt.y*divisions)/divisions,-5,5);
      if(force || value!==drag.value) {
        drag.value=value;
        self.options.onPianoKeyClick(value);
      }
    }

    this.canvas.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const pt = getWorldFromEvent(e);

      if (self.adjustablePitch && self.options.onPianoKeyClick) {
        if(self.pitchDrag) return;
        const keys=self.pianoAxisVisible && pt.px<=54;
        const change=keys || Math.abs(pt.py-self.worldToPxY(self.lineHeight))>8;
        self.pitchDrag={id:e.pointerId,start:pt.py,change,keys,value:self.lineHeight};
        if(change) {
          try { self.canvas.setPointerCapture(e.pointerId); } catch (_) {}
          setPitch(pt,true);
          return;
        }
      }
      // Piano axis key click detection (left strip)
      if (self.pianoAxisVisible && !self.lastBlindMode && pt.px <= 54 && self.options.onPianoKeyClick) {
        const yRounded = Math.round(pt.y);
        if (yRounded >= -5 && yRounded <= 5) {
          self.options.onPianoKeyClick(yRounded);
          return;
        }
      }

      // Blind contour sketching mode
      if (self.lastBlindMode && self.options.allowBlindSketch && self.options.onSketchStart) {
        self.isSketching = true;
        try { self.canvas.setPointerCapture(e.pointerId); } catch (_) {}
        self.options.onSketchStart(pt.x, pt.y);
        return;
      }

      self.isPointerDown = true;
      try { self.canvas.setPointerCapture(e.pointerId); } catch (_) {}
      if (self.options.onScrubStart) self.options.onScrubStart(pt.x);
    });

    this.canvas.addEventListener('pointermove', function (e) {
      const pt = getWorldFromEvent(e);
      if(self.pitchDrag) {
        const drag=self.pitchDrag;
        if(e.pointerId!==drag.id) return;
        if(!drag.change && Math.abs(pt.py-drag.start)>7) {
          drag.change=true;
          self.isPointerDown=false;
          if(self.options.onScrubEnd) self.options.onScrubEnd();
        }
        if(drag.change) { setPitch(pt,false); return; }
      }
      if (self.isSketching && self.options.onSketchMove) {
        self.options.onSketchMove(pt.x, pt.y);
        return;
      }
      if (!self.isPointerDown) return;
      if (self.options.onScrubMove) self.options.onScrubMove(pt.x);
    });

    function endPointer(e) {
      if(self.pitchDrag) {
        if(self.pitchDrag.id!==e.pointerId) return;
        const changed=self.pitchDrag.change;
        self.pitchDrag=null;
        if(changed) {
          try { self.canvas.releasePointerCapture(e.pointerId); } catch (_) {}
          return;
        }
      }
      if (self.isSketching) {
        self.isSketching = false;
        try { self.canvas.releasePointerCapture(e.pointerId); } catch (_) {}
        if (self.options.onSketchEnd) self.options.onSketchEnd();
        return;
      }
      if (!self.isPointerDown) return;
      self.isPointerDown = false;
      try { self.canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      if (self.options.onScrubEnd) self.options.onScrubEnd();
    }

    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);
    this.canvas.addEventListener('lostpointercapture', endPointer);
  };

  GraphRenderer.prototype.resize = function () {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(260, Math.floor(rect.width));
    const h = Math.max(132, Math.floor(rect.height));
    const dpr = Math.min(root.devicePixelRatio || 1, 2);
    this._idleFrame = null;
    this.width = w;
    this.height = h;
    this.dpr = dpr;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  GraphRenderer.prototype.worldToPxX = function (x) {
    const padL = this._getLeftPad();
    const padR = this.options.padding;
    const plotW = this.width - padL - padR;
    return padL + ((x - this.options.xMin) / (this.options.xMax - this.options.xMin)) * plotW;
  };

  GraphRenderer.prototype.worldToPxY = function (y) {
    const padTop = typeof this.options.topPadding === 'number' ? this.options.topPadding : this.options.padding;
    const padBot = this.options.padding;
    const plotH = this.height - padTop - padBot;
    return padTop + ((this.options.yMax - y) / (this.options.yMax - this.options.yMin)) * plotH;
  };

  GraphRenderer.prototype.addRipple = function (x, y, color) {
    if (!NS.isFiniteReal(x) || !NS.isFiniteReal(y)) return;
    let resolved = color || '#ffffff';
    if (typeof resolved === 'string' && resolved.startsWith('var(')) {
      const m = resolved.match(/^var\(\s*(--[^),\s]+)\s*(?:,\s*([^)]+))?\)$/);
      resolved = m ? getCssVar(m[1], m[2] || '#facc15') : '#facc15';
    }
    this.ripples.push({ x: x, y: y, color: resolved, age: 0, maxAge: 32 });
  };

  GraphRenderer.prototype._getPalette = function () {
    const isLight = false; // The plot always uses the dark palette.
    return {
      bg: getCssVar('--canvas-bg', '#050608'),
      grid: getCssVar('--canvas-grid', 'rgba(255,255,255,0.08)'),
      axis: getCssVar('--canvas-axis', '#f1f5f9'),
      label: getCssVar('--canvas-label', 'rgba(226,232,240,0.72)'),
      curve1: getCssVar('--curve-1', '#facc15'),
      curve1Dim: getCssVar('--curve-1-dim', 'rgba(250,204,21,0.22)'),
      curve2: getCssVar('--curve-2', '#38bdf8'),
      curve2Dim: getCssVar('--curve-2-dim', 'rgba(56,189,248,0.22)'),
      posFill: getCssVar('--sign-pos-fill', 'rgba(34,197,94,0.12)'),
      negFill: getCssVar('--sign-neg-fill', 'rgba(139,92,246,0.14)'),
      stepStroke: getCssVar('--step-stroke', 'rgba(56,189,248,0.85)'),
      tangent: getCssVar('--tangent-color', '#fb7185'),
      dotCore: getCssVar('--dot-core', '#ffffff'),
      textMain: '#f4f5ff',
      loopShade: isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(2, 6, 23, 0.36)',
      pianoSelectedStroke: isLight ? '#0f172a' : '#ffffff',
      intersectionNearFill: isLight ? '#be123c' : '#ffffff',
      unisonBridge: isLight ? '#0f172a' : '#ffffff'
    };
  };

  GraphRenderer.prototype._drawPianoAxis = function (scaleMode, activePianoY, pal) {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = '700 10px "Segoe UI", "Arial", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let yInt = -5; yInt <= 5; yInt++) {
      if(this.referenceC4 && yInt!==0) continue;
      const py = this.worldToPxY(yInt);
      const pyAbove = this.worldToPxY(yInt + 0.44);
      const pyBelow = this.worldToPxY(yInt - 0.44);
      const keyH = Math.max(14, Math.abs(pyBelow - pyAbove));
      const keyW = 46;
      const xLeft = 6;
      const info = NS.yToNoteInfo(yInt, scaleMode || 'continuous');
      const pc = ((info.midi % 12) + 12) % 12;
      const baseColor = PITCH_CLASS_COLORS[pc] || '#64748b';
      const isSelected = activePianoY === yInt;
      const isRoot = yInt === 0;

      ctx.fillStyle = isSelected ? baseColor : baseColor + (isRoot ? '44' : '26');
      ctx.strokeStyle = isSelected ? pal.pianoSelectedStroke : isRoot ? baseColor : baseColor + '88';
      ctx.lineWidth = isSelected ? 2.2 : isRoot ? 1.8 : 1;

      // Rounded key pill
      const r = 5;
      const yTop = py - keyH * 0.5;
      ctx.beginPath();
      ctx.moveTo(xLeft + r, yTop);
      ctx.lineTo(xLeft + keyW - r, yTop);
      ctx.quadraticCurveTo(xLeft + keyW, yTop, xLeft + keyW, yTop + r);
      ctx.lineTo(xLeft + keyW, yTop + keyH - r);
      ctx.quadraticCurveTo(xLeft + keyW, yTop + keyH, xLeft + keyW - r, yTop + keyH);
      ctx.lineTo(xLeft + r, yTop + keyH);
      ctx.quadraticCurveTo(xLeft, yTop + keyH, xLeft, yTop + keyH - r);
      ctx.lineTo(xLeft, yTop + r);
      ctx.quadraticCurveTo(xLeft, yTop, xLeft + r, yTop);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isSelected ? '#0b1026' : pal.textMain;
      ctx.direction = 'rtl';
      ctx.fillText(info.hebrew.replace(/(\d+)$/,' $1'), xLeft + keyW * 0.5, py);
    }
    ctx.restore();
  };

  GraphRenderer.prototype._drawPianoGuide = function (activePianoY, pianoHits, pal) {
    if (typeof activePianoY !== 'number' || !NS.isFiniteReal(activePianoY)) return;
    const ctx = this.ctx;
    const py = this.worldToPxY(activePianoY);
    const left = this.worldToPxX(this.options.xMin);
    const right = this.worldToPxX(this.options.xMax);

    ctx.save();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(left, py);
    ctx.lineTo(right, py);
    ctx.stroke();
    ctx.setLineDash([]);

    if (Array.isArray(pianoHits)) {
      for (let i = 0; i < pianoHits.length; i++) {
        const pt = pianoHits[i];
        const px = this.worldToPxX(pt.x);
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  GraphRenderer.prototype._drawLoopRange = function (loopRange, pal) {
    if (!Array.isArray(loopRange) || loopRange.length !== 2) return;
    const ctx = this.ctx;
    const padT = typeof this.options.topPadding === 'number' ? this.options.topPadding : this.options.padding;
    const padB = this.options.padding;
    const left = this.worldToPxX(this.options.xMin);
    const right = this.worldToPxX(this.options.xMax);
    const lx1 = this.worldToPxX(loopRange[0]);
    const lx2 = this.worldToPxX(loopRange[1]);

    ctx.save();
    ctx.fillStyle = pal.loopShade;
    if (lx1 > left) ctx.fillRect(left, padT, lx1 - left, this.height - padT - padB);
    if (right > lx2) ctx.fillRect(lx2, padT, right - lx2, this.height - padT - padB);

    ctx.strokeStyle = pal.curve2;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(lx1, padT);
    ctx.lineTo(lx1, this.height - padB);
    ctx.moveTo(lx2, padT);
    ctx.lineTo(lx2, this.height - padB);
    ctx.stroke();
    ctx.restore();
  };

  GraphRenderer.prototype._drawAxes = function (pal, showGrid, constantGuide) {
    const ctx = this.ctx;
    const o = this.options;
    const left = this.worldToPxX(o.xMin);
    const right = this.worldToPxX(o.xMax);
    const top = this.worldToPxY(o.yMax);
    const bottom = this.worldToPxY(o.yMin);
    const originX = this.worldToPxX(0);
    const originY = this.worldToPxY(0);

    // Grid lines
    if (showGrid) {
      ctx.save();
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = Math.ceil(o.xMin); gx <= Math.floor(o.xMax); gx++) {
        if (gx === 0) continue;
        const px = Math.round(this.worldToPxX(gx)) + 0.5;
        ctx.moveTo(px, top);
        ctx.lineTo(px, bottom);
      }
      for (let gy = Math.ceil(o.yMin); gy <= Math.floor(o.yMax); gy++) {
        if (gy === 0) continue;
        const py = Math.round(this.worldToPxY(gy)) + 0.5;
        ctx.moveTo(left, py);
        ctx.lineTo(right, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Main axes with crisp MathMotion arrowheads
    ctx.save();
    ctx.strokeStyle = pal.axis;
    ctx.fillStyle = pal.axis;
    ctx.lineWidth = 1.1;

    // X axis
    ctx.beginPath();
    ctx.moveTo(left - 6, originY);
    ctx.lineTo(right + 10, originY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(right + 15, originY);
    ctx.lineTo(right + 5, originY - 4.5);
    ctx.lineTo(right + 5, originY + 4.5);
    ctx.closePath();
    ctx.fill();

    // Y axis
    ctx.beginPath();
    ctx.moveTo(originX, bottom + 6);
    ctx.lineTo(originX, top - 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(originX, top - 15);
    ctx.lineTo(originX - 4.5, top - 5);
    ctx.lineTo(originX + 4.5, top - 5);
    ctx.closePath();
    ctx.fill();

    // Axis ticks and LTR numbers
    ctx.font = '500 12px "Heebo Variable", system-ui, sans-serif';
    ctx.fillStyle = pal.label;
    ctx.direction = 'ltr';

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let tx = Math.ceil(o.xMin); tx <= Math.floor(o.xMax); tx++) {
      if (tx === 0) continue;
      const px = this.worldToPxX(tx);
      ctx.beginPath();
      ctx.moveTo(px, originY - 4);
      ctx.lineTo(px, originY + 4);
      ctx.stroke();
      if (Math.abs(tx) % 2 === 0) {
        ctx.fillText(tx < 0 ? '-' + Math.abs(tx) : String(tx), px, originY + 7);
      }
    }

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let ty = Math.ceil(o.yMin); ty <= Math.floor(o.yMax); ty++) {
      if (ty === 0) continue;
      const py = this.worldToPxY(ty);
      ctx.beginPath();
      ctx.moveTo(originX - 4, py);
      ctx.lineTo(originX + 4, py);
      ctx.stroke();
      if (Math.abs(ty) % 2 === 0) {
        ctx.fillText(ty < 0 ? '-' + Math.abs(ty) : String(ty), originX - (ty === constantGuide ? 20 : 8), py - (ty === constantGuide ? Math.min(10, (this.height-80)/12) : 0));
      }
    }

    // x and y axis variable labels
    ctx.font = 'italic 700 13px Georgia, "Times New Roman", serif';
    ctx.fillStyle = pal.axis;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('x', right + 19, originY);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('y', originX, top - 18);

    ctx.restore();
  };

  GraphRenderer.prototype._drawSignZones = function (fn, endX, pal) {
    const ctx = this.ctx;
    const o = this.options;
    const samples = 240;
    const originY = this.worldToPxY(0);
    const maxDrawX = NS.clamp(endX, o.xMin, o.xMax);

    ctx.save();
    for (let pass = 0; pass < 2; pass++) {
      const wantPos = pass === 0;
      ctx.fillStyle = wantPos ? pal.posFill : pal.negFill;
      ctx.beginPath();
      let active = false;
      let startPx = 0;
      let lastPx = 0;
      for (let i = 0; i <= samples; i++) {
        const x = o.xMin + (i / samples) * (maxDrawX - o.xMin);
        const y = fn(x);
        const valid = NS.isFiniteReal(y) && (wantPos ? y > 0.005 : y < -0.005);
        const px = this.worldToPxX(x);
        if (valid) {
          const yc = NS.clamp(y, o.yMin - 0.5, o.yMax + 0.5);
          const py = this.worldToPxY(yc);
          if (!active) {
            startPx = px;
            ctx.moveTo(px, originY);
            ctx.lineTo(px, py);
            active = true;
          } else {
            ctx.lineTo(px, py);
          }
          lastPx = px;
        } else if (active) {
          ctx.lineTo(lastPx, originY);
          ctx.lineTo(startPx, originY);
          ctx.closePath();
          active = false;
        }
      }
      if (active) {
        ctx.lineTo(lastPx, originY);
        ctx.lineTo(startPx, originY);
        ctx.closePath();
      }
      ctx.fill();
    }
    ctx.restore();
  };

  GraphRenderer.prototype._drawCurve = function (fn, xStart, xEnd, color, lineWidth, glow, dashed, clipRect, primary) {
    const ctx = this.ctx;
    const o = this.options;
    if (xEnd <= xStart) return;
    const samples = Math.min(1100, Math.max(300, Math.round(this.width * 1.45)));
    const dx = (xEnd - xStart) / samples;

    ctx.save();
    if (clipRect) {
      ctx.beginPath();
      ctx.rect(clipRect.x, clipRect.y, clipRect.w, clipRect.h);
      ctx.clip();
    }
    if (primary) {
      const g = ctx.createLinearGradient(0, 0, this.width, 0);
      g.addColorStop(0, '#68ceff');
      g.addColorStop(.52, '#a39aff');
      g.addColorStop(1, '#c895ff');
      ctx.strokeStyle = g;
    } else ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dashed) ctx.setLineDash(dashed);
    if (glow) {
      ctx.shadowColor = color;
      ctx.shadowBlur = glow;
    }

    ctx.beginPath();
    let penDown = false;
    let prevX = xStart;
    let prevY = fn(xStart);

    for (let i = 0; i <= samples; i++) {
      const x = xStart + i * dx;
      const y = fn(x);
      if (!NS.isFiniteReal(y) || Math.abs(y) > o.yMax + 8) {
        penDown = false;
      } else if (!penDown || NS.isDiscontinuous(fn, prevX, x, prevY, y, 6.2)) {
        ctx.moveTo(this.worldToPxX(x), this.worldToPxY(y));
        penDown = true;
      } else {
        ctx.lineTo(this.worldToPxX(x), this.worldToPxY(y));
      }
      prevX = x;
      prevY = y;
    }
    ctx.stroke();
    ctx.restore();
  };

  GraphRenderer.prototype._drawRateOfChangeSteps = function (fn, currentX, pal) {
    const ctx = this.ctx;
    const o = this.options;
    ctx.save();
    ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.direction = 'ltr';

    for (let x0 = Math.ceil(o.xMin); x0 < Math.floor(o.xMax); x0++) {
      const x1 = x0 + 1;
      if (x0 > currentX) break;
      const y0 = fn(x0);
      const y1 = fn(x1);
      if (!NS.isFiniteReal(y0) || !NS.isFiniteReal(y1)) continue;
      if (Math.abs(y0) > o.yMax + 0.5 || Math.abs(y1) > o.yMax + 0.5) continue;
      if (NS.isDiscontinuous(fn, x0, x1, y0, y1, 5.5)) continue;

      const px0 = this.worldToPxX(x0);
      const py0 = this.worldToPxY(y0);
      const px1 = this.worldToPxX(x1);
      const py1 = this.worldToPxY(y1);
      const dy = y1 - y0;
      const isActive = currentX >= x0 && currentX < x1;

      ctx.strokeStyle = isActive ? pal.curve1 : pal.stepStroke;
      ctx.lineWidth = isActive ? 2.4 : 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(px0, py0);
      ctx.lineTo(px1, py0);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.strokeStyle = dy > 0.02 ? '#22c55e' : dy < -0.02 ? '#f43f5e' : '#94a3b8';
      ctx.lineWidth = isActive ? 2.8 : 1.8;
      ctx.beginPath();
      ctx.moveTo(px1, py0);
      ctx.lineTo(px1, py1);
      ctx.stroke();

      ctx.fillStyle = isActive ? pal.curve1 : pal.stepStroke;
      ctx.beginPath();
      ctx.arc(px0, py0, isActive ? 4.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();

      const label = (dy > 0.005 ? '+' : '') + NS.formatNumberLTR(dy, 2);
      const midY = (py0 + py1) * 0.5;
      ctx.fillStyle = dy > 0.02 ? '#4ade80' : dy < -0.02 ? '#fb7185' : pal.label;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px1 + 5, midY);
    }
    ctx.restore();
  };

  /**
   * Corner-aware tangent renderer:
   * - smooth: dashed tangent segment
   * - corner (e.g. |x| at x=0): two diverging one-sided slope rays + diamond marker
   * - jump / undefined: draw nothing
   */
  GraphRenderer.prototype._drawTangent = function (fn, x, pal) {
    const y = fn(x);
    if (!NS.isFiniteReal(y) || Math.abs(y) > this.options.yMax + 0.5) return;
    const info = NS.analyzeDerivative(fn, x);
    if (info.kind === 'undefined' || info.kind === 'jump') return;

    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = pal.tangent;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 3]);

    if (info.kind === 'corner') {
      const cx = NS.isFiniteReal(info.cornerX) ? info.cornerX : x;
      const cy = fn(cx);
      if (!NS.isFiniteReal(cy)) {
        ctx.restore();
        return;
      }
      const span = 0.85;
      const dL = NS.clamp(info.dLeft, -10, 10);
      const dR = NS.clamp(info.dRight, -10, 10);
      ctx.beginPath();
      ctx.moveTo(this.worldToPxX(cx), this.worldToPxY(cy));
      ctx.lineTo(this.worldToPxX(cx - span), this.worldToPxY(cy - dL * span));
      ctx.moveTo(this.worldToPxX(cx), this.worldToPxY(cy));
      ctx.lineTo(this.worldToPxX(cx + span), this.worldToPxY(cy + dR * span));
      ctx.stroke();

      ctx.setLineDash([]);
      const px = this.worldToPxX(cx);
      const py = this.worldToPxY(cy);
      ctx.fillStyle = pal.tangent;
      ctx.beginPath();
      ctx.moveTo(px, py - 7);
      ctx.lineTo(px + 7, py);
      ctx.lineTo(px, py + 7);
      ctx.lineTo(px - 7, py);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }

    const clampedSlope = NS.clamp(info.slope, -12, 12);
    const halfSpan = 1.05 / Math.sqrt(1 + clampedSlope * clampedSlope * 0.25);
    ctx.beginPath();
    ctx.moveTo(this.worldToPxX(x - halfSpan), this.worldToPxY(y - clampedSlope * halfSpan));
    ctx.lineTo(this.worldToPxX(x + halfSpan), this.worldToPxY(y + clampedSlope * halfSpan));
    ctx.stroke();
    ctx.restore();
  };

  GraphRenderer.prototype._drawKeyPoints = function (keyPoints, pal) {
    if (!keyPoints) return;
    const ctx = this.ctx;
    const o = this.options;
    ctx.save();

    if (keyPoints.roots) {
      for (let i = 0; i < keyPoints.roots.length; i++) {
        const pt = keyPoints.roots[i];
        if (Math.abs(pt.x) > o.xMax) continue;
        const px = this.worldToPxX(pt.x);
        const py = this.worldToPxY(0);
        ctx.fillStyle = '#22c55e';
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    if (keyPoints.yIntercept && Math.abs(keyPoints.yIntercept.y) <= o.yMax) {
      const px = this.worldToPxX(0);
      const py = this.worldToPxY(keyPoints.yIntercept.y);
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (keyPoints.extrema) {
      for (let i = 0; i < keyPoints.extrema.length; i++) {
        const pt = keyPoints.extrema[i];
        if (Math.abs(pt.y) > o.yMax) continue;
        const px = this.worldToPxX(pt.x);
        const py = this.worldToPxY(pt.y);
        ctx.fillStyle = '#f97316';
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, py - 6);
        ctx.lineTo(px + 6, py);
        ctx.lineTo(px, py + 6);
        ctx.lineTo(px - 6, py);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  GraphRenderer.prototype._drawIntersections = function (intersections, currentX, pal) {
    if (!intersections || !intersections.length) return;
    const ctx = this.ctx;
    ctx.save();
    for (let i = 0; i < intersections.length; i++) {
      const pt = intersections[i];
      if (Math.abs(pt.y) > this.options.yMax + 0.5) continue;
      const px = this.worldToPxX(pt.x);
      const py = this.worldToPxY(pt.y);
      const near = Math.abs(currentX - pt.x) < 0.25;
      ctx.fillStyle = near ? pal.intersectionNearFill : '#fb7185';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = near ? 3 : 2;
      if (near) {
        ctx.shadowColor = '#fb7185';
        ctx.shadowBlur = 18;
      }
      ctx.beginPath();
      ctx.arc(px, py, near ? 8.5 : 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  };

  GraphRenderer.prototype._drawTracerOrb = function (x, y, color, coreColor) {
    if (!NS.isFiniteReal(y) || y < this.options.yMin - 0.5 || y > this.options.yMax + 0.5) return;
    const px = this.worldToPxX(x);
    const py = this.worldToPxY(y);
    const ctx = this.ctx;
    ctx.save();

    ctx.globalAlpha = 0.14;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px, py, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.arc(px, py, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.85;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(px, py, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(px, py, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  GraphRenderer.prototype._drawRipples = function () {
    const ctx = this.ctx;
    const alive = [];
    for (let i = 0; i < this.ripples.length; i++) {
      const r = this.ripples[i];
      r.age++;
      if (r.age >= r.maxAge) continue;
      const p = r.age / r.maxAge;
      const px = this.worldToPxX(r.x);
      const py = this.worldToPxY(r.y);
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = (1 - p) * 0.75;
      ctx.lineWidth = 2.5 * (1 - p) + 0.5;
      ctx.beginPath();
      ctx.arc(px, py, 8 + p * 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      alive.push(r);
    }
    this.ripples = alive;
  };

  GraphRenderer.prototype._drawUserSketch = function (sketch, pal, dashed) {
    if (!Array.isArray(sketch) || sketch.length < 2) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = pal.curve2;
    ctx.lineWidth = dashed ? 2.6 : 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dashed) ctx.setLineDash([6, 4]);
    else {
      ctx.shadowColor = pal.curve2;
      ctx.shadowBlur = 10;
    }
    ctx.beginPath();
    for (let i = 0; i < sketch.length; i++) {
      const px = this.worldToPxX(sketch[i].x);
      const py = this.worldToPxY(sketch[i].y);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  };

  GraphRenderer.prototype._drawBlindCurtain = function (state, pal) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const freq = NS.isFiniteReal(state.liveFreq) ? state.liveFreq : NS.C4_HZ;
    const phase = state.isPlaying && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? (state.time || 0) * .008 : 0;
    const active = !!state.isPlaying;

    ctx.save();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle reference midline (y = 0) to help melodic contour sketching
    const oy = this.worldToPxY(0);
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(32, oy);
    ctx.lineTo(w - 32, oy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Soft concentric glow
    const rad = Math.min(w, h) * 0.34;
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, rad);
    grad.addColorStop(0, active ? 'rgba(124, 97, 245, 0.2)' : 'rgba(56, 189, 248, 0.08)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Live oscilloscope wave reflecting current pitch frequency
    const cy = h * 0.5;
    const cycles = NS.clamp(freq / 75, 2, 14);
    const amp = active ? Math.min(h * 0.18, 66) : 14;
    ctx.strokeStyle = active ? pal.curve1 : pal.curve2;
    ctx.lineWidth = active ? 3.2 : 2;
    ctx.shadowColor = active ? pal.curve1 : pal.curve2;
    ctx.shadowBlur = active ? 18 : 6;
    ctx.beginPath();
    for (let px = 28; px <= w - 28; px += 2) {
      const u = (px - 28) / Math.max(1, w - 56);
      const env = Math.sin(u * Math.PI);
      const y = cy + Math.sin(u * cycles * Math.PI * 2 - phase) * amp * env;
      if (px === 28) ctx.moveTo(px, y);
      else ctx.lineTo(px, y);
    }
    ctx.stroke();
    ctx.restore();

    // User's Kodaly contour sketch drawn over the curtain
    if (state.userSketch && state.userSketch.length > 1) {
      this._drawUserSketch(state.userSketch, pal, false);
    }

    ctx.save();
    ctx.font = '600 16px "Heebo Variable", sans-serif';
    ctx.fillStyle = pal.textMain;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.direction = 'rtl';
    ctx.fillText(active ? 'הקשיבו לשינויים בגובה הצליל' : (state.blindSubtitle || 'האזינו ונסו לדמיין את צורת הגרף'), w / 2, 22, w - 40);
    if (state.userSketch) {
      ctx.font = '500 14px "Heebo Variable", sans-serif';
      ctx.fillStyle = pal.label;
      ctx.textBaseline = 'bottom';
      ctx.fillText('אפשר לצייר כאן את מסלול הצליל', w / 2, h - 12, w - 40);
    }
    ctx.restore();
  };

  function isolatePillMath(text) {
    const raw = String(text);
    if (!/[\u0590-\u05FF]/.test(raw) || raw.indexOf('\u2066') !== -1) return raw;
    // Wrap each maximal contiguous math span (without splitting factored/compound equations)
    const MATH_CHAR = '[A-Za-z0-9()\\[\\]|²³+\\-−*/^,=<>≠≤≥≈.Δ]';
    const re = new RegExp(MATH_CHAR + '(?:[ \\t]*' + MATH_CHAR + ')*', 'g');
    return raw.replace(re, function (match) {
      return '\u2066' + match + '\u2069';
    });
  }

  function rectOverlapsAny(box, placed, pad) {
    const p = pad || 3;
    for (let i = 0; i < placed.length; i++) {
      const r = placed[i];
      if (
        box.x < r.x + r.w + p &&
        box.x + box.w + p > r.x &&
        box.y < r.y + r.h + p &&
        box.y + box.h + p > r.y
      ) {
        return true;
      }
    }
    return false;
  }

  GraphRenderer.prototype._drawPill = function (text, anchorX, anchorY, clipRect, opts, placedRects) {
    if (!text) return null;
    const o = opts || {};
    const ctx = this.ctx;
    const hasHebrew = /[\u0590-\u05FF]/.test(String(text));
    const displayText = hasHebrew ? isolatePillMath(text) : String(text);

    ctx.save();
    ctx.font = o.font || '600 11px "Heebo Variable", system-ui, sans-serif';
    ctx.direction = hasHebrew ? 'rtl' : 'ltr';
    const padX = 7;
    const pillH = 20;
    const maxW = Math.max(60, clipRect.w - 16);
    const metrics = ctx.measureText(displayText);
    const textW = Math.min(metrics.width, maxW - padX * 2);
    const pillW = textW + padX * 2;

    const minX = clipRect.x + 6;
    const maxX = Math.max(minX, clipRect.x + clipRect.w - pillW - 6);
    const minY = clipRect.y + 6;
    const maxY = Math.max(minY, clipRect.y + clipRect.h - pillH - 6);

    const baseBoxX = o.align === 'right'
      ? anchorX - pillW - (o.offsetX || 0)
      : o.align === 'left'
        ? anchorX + (o.offsetX || 0)
        : anchorX - pillW * 0.5;
    let baseBoxY = o.preferAbove ? (anchorY - pillH - (o.offsetY || 10)) : (anchorY + (o.offsetY || 0));
    if (o.preferAbove && baseBoxY < minY) {
      baseBoxY = anchorY + (o.offsetY || 10);
    }

    let boxX = NS.clamp(baseBoxX, minX, maxX);
    let boxY = NS.clamp(baseBoxY, minY, maxY);

    // Collision avoidance against previously placed pills inside the same frame
    if (Array.isArray(placedRects)) {
      if (placedRects.length) {
        const stepY = pillH + 4;
        const offsets = [
          [0, 0],
          [0, stepY],
          [0, -stepY],
          [0, stepY * 2],
          [0, -stepY * 2],
          [-Math.min(pillW * 0.65, 54), 0],
          [Math.min(pillW * 0.65, 54), 0],
          [-Math.min(pillW * 0.65, 54), stepY],
          [Math.min(pillW * 0.65, 54), -stepY]
        ];
        for (let i = 0; i < offsets.length; i++) {
          const cand = {
            x: NS.clamp(baseBoxX + offsets[i][0], minX, maxX),
            y: NS.clamp(baseBoxY + offsets[i][1], minY, maxY),
            w: pillW,
            h: pillH
          };
          if (!rectOverlapsAny(cand, placedRects, 3)) {
            boxX = cand.x;
            boxY = cand.y;
            break;
          }
        }
      }
      placedRects.push({ x: boxX, y: boxY, w: pillW, h: pillH });
    }

    const r = 6;
    ctx.fillStyle = o.bg || 'rgba(10, 14, 24, 0.88)';
    ctx.strokeStyle = o.border || 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(boxX + r, boxY);
    ctx.lineTo(boxX + pillW - r, boxY);
    ctx.quadraticCurveTo(boxX + pillW, boxY, boxX + pillW, boxY + r);
    ctx.lineTo(boxX + pillW, boxY + pillH - r);
    ctx.quadraticCurveTo(boxX + pillW, boxY + pillH, boxX + pillW - r, boxY + pillH);
    ctx.lineTo(boxX + r, boxY + pillH);
    ctx.quadraticCurveTo(boxX, boxY + pillH, boxX, boxY + pillH - r);
    ctx.lineTo(boxX, boxY + r);
    ctx.quadraticCurveTo(boxX, boxY, boxX + r, boxY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = o.textColor || '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(displayText, boxX + pillW * 0.5, boxY + pillH * 0.5 + 0.5, maxW - padX * 2);
    ctx.restore();
    return { x: boxX, y: boxY, w: pillW, h: pillH };
  };

  GraphRenderer.prototype._drawExtraLineLabels = function (extraLines, clipRect, pal, placedRects) {
    if (!Array.isArray(extraLines) || !extraLines.length) return;
    const o = this.options;
    for (let i = 0; i < extraLines.length; i++) {
      const line = extraLines[i];
      if (!line || typeof line.fn !== 'function' || !line.label) continue;
      const color = line.color || pal.label;

      // Sample right-to-left for a comfortable in-bounds anchor so labels stay visible
      let anchorX = NaN;
      let anchorY = NaN;
      const candidates = [];
      for (let s = 0; s <= 24; s++) {
        candidates.push(o.xMax - (s / 24) * (o.xMax - o.xMin));
      }
      for (let c = 0; c < candidates.length; c++) {
        const wx = candidates[c];
        if (wx > o.xMax - 0.5 || wx < o.xMin + 0.5) continue;
        const wy = line.fn(wx);
        if (NS.isFiniteReal(wy) && wy >= o.yMin + 0.65 && wy <= o.yMax - 0.65) {
          anchorX = this.worldToPxX(wx);
          anchorY = this.worldToPxY(wy);
          break;
        }
      }
      if (!NS.isFiniteReal(anchorX)) {
        anchorX = clipRect.x + clipRect.w - 60;
        anchorY = clipRect.y + 24 + i * 24;
      }

      this._drawPill(line.label, anchorX, anchorY, clipRect, {
        border: color,
        textColor: color,
        bg: 'rgba(6, 9, 16, 0.86)',
        preferAbove: true,
        offsetY: 8
      }, placedRects);
    }
  };

  GraphRenderer.prototype._drawVerticalLine = function (vLine, clipRect, pal, placedRects) {
    if (!vLine || !NS.isFiniteReal(vLine.x)) return;
    const ctx = this.ctx;
    const px = this.worldToPxX(vLine.x);
    const color = vLine.color || '#f43f5e';
    const inBounds = px >= clipRect.x - 4 && px <= clipRect.x + clipRect.w + 4;
    if (!inBounds) return;

    ctx.save();
    ctx.beginPath();
    ctx.rect(clipRect.x, clipRect.y, clipRect.w, clipRect.h);
    ctx.clip();

    ctx.strokeStyle = color;
    ctx.lineWidth = 3.2;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(px, clipRect.y);
    ctx.lineTo(px, clipRect.y + clipRect.h);
    ctx.stroke();

    // Subtle glowing halo band emphasizing "infinitely many y values at this x"
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.14;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(px, clipRect.y);
    ctx.lineTo(px, clipRect.y + clipRect.h);
    ctx.stroke();
    ctx.restore();

    if (vLine.label) {
      const onRightHalf = px > clipRect.x + clipRect.w * 0.58;
      this._drawPill(vLine.label, px, clipRect.y + 12, clipRect, {
        border: color,
        textColor: '#fff1f2',
        bg: 'rgba(40, 8, 16, 0.90)',
        align: onRightHalf ? 'right' : 'left',
        offsetX: 10,
        offsetY: 0,
        font: '700 11.5px "Heebo Variable", system-ui, sans-serif'
      }, placedRects);
    }
  };

  GraphRenderer.prototype._drawPinnedPoints = function (pinnedPoints, clipRect, pal, placedRects) {
    if (!Array.isArray(pinnedPoints) || !pinnedPoints.length) return;
    const ctx = this.ctx;
    const o = this.options;

    for (let i = 0; i < pinnedPoints.length; i++) {
      const pt = pinnedPoints[i];
      if (!pt || !NS.isFiniteReal(pt.x) || !NS.isFiniteReal(pt.y)) continue;
      if (pt.x < o.xMin - 0.1 || pt.x > o.xMax + 0.1 || pt.y < o.yMin - 0.1 || pt.y > o.yMax + 0.1) continue;

      const px = this.worldToPxX(pt.x);
      const py = this.worldToPxY(pt.y);
      const color = pt.color || pal.curve1;

      ctx.save();
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(px, py, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.fillStyle = '#05080f';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(px, py, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px, py, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (pt.label) {
        this._drawPill(pt.label, px, py, clipRect, {
          border: color,
          textColor: '#f8fafc',
          bg: 'rgba(8, 12, 22, 0.90)',
          preferAbove: true,
          offsetY: 11,
          font: '700 11px "Heebo Variable", ui-monospace, SFMono-Regular, Menlo, monospace'
        }, placedRects);
      }
    }
  };

  function computeOverlayCacheMeta(state) {
    const extra = Array.isArray(state.extraLines) ? state.extraLines : null;
    const pinned = Array.isArray(state.pinnedPoints) ? state.pinnedPoints : null;
    const vLine = state.verticalLine || null;
    const extraFns = [];
    const extraMeta = extra
      ? extra.map(function (ln) {
          extraFns.push(ln ? ln.fn : null);
          return ln ? { color: ln.color || null, label: ln.label || null, dashed: !!ln.dashed } : null;
        })
      : null;
    const pinnedMeta = pinned
      ? pinned.map(function (pt) {
          return pt ? { x: pt.x, y: pt.y, label: pt.label || null, color: pt.color || null } : null;
        })
      : null;
    const vMeta = vLine ? { x: vLine.x, color: vLine.color || null, label: vLine.label || null } : null;
    const key = JSON.stringify({
      overlayKey: state.overlayKey == null ? '' : String(state.overlayKey),
      verticalLine: vMeta,
      pinnedPoints: pinnedMeta,
      extraLines: extraMeta
    });
    return { key: key, extraFns: extraFns };
  }

  GraphRenderer.prototype.render = function (state) {
    // Pause expensive redraws while the learner reads. Track the length of the
    // sketch separately and serialize overlay state so changes to overlayKey,
    // pinnedPoints, verticalLine, or extraLines always invalidate the cache.
    const overlayMeta = computeOverlayCacheMeta(state);
    if (state.isPlaying || this.ripples.length || this.isPointerDown || this.isSketching) {
      this._idleFrame = null;
    } else {
      const previous = this._idleFrame;
      const points = state.userSketch ? state.userSketch.length : 0;
      const fonts = document.fonts && document.fonts.status;
      const theme = document.documentElement.dataset.theme;
      const sameExtraFns = previous &&
        previous.extraFns.length === overlayMeta.extraFns.length &&
        previous.extraFns.every(function (fn, idx) { return fn === overlayMeta.extraFns[idx]; });
      const prevKeys = previous ? Object.keys(previous.state) : [];
      const currKeys = Object.keys(state);
      if (previous && previous.points === points && previous.fonts === fonts && previous.theme === theme &&
          previous.overlayKeySig === overlayMeta.key && sameExtraFns &&
          prevKeys.length === currKeys.length &&
          currKeys.every(key => key === 'time' ||
            key === 'overlayKey' || key === 'pinnedPoints' || key === 'verticalLine' || key === 'extraLines' ||
            (key === 'reelOverlay'
              ? previous.state.reelOverlay?.title === state.reelOverlay?.title
              : previous.state[key] === state[key]))) return;
      this._idleFrame = { state, points, fonts, theme, overlayKeySig: overlayMeta.key, extraFns: overlayMeta.extraFns };
    }
    const ctx = this.ctx;
    const pal = this._getPalette();
    const o = this.options;

    this.pianoAxisVisible = !!state.showPianoAxis && !state.blindMode;
    this.referenceC4=!!state.referenceC4 && !state.blindMode;
    this.adjustablePitch=!!state.adjustablePitch && !state.blindMode;
    this.lineHeight=state.constantGuide;
    if(!this.adjustablePitch) this.pitchDrag=null;
    this.lastBlindMode = !!state.blindMode;

    ctx.save();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();

    if (state.blindMode) {
      this._drawBlindCurtain(state, pal);
      return;
    }

    const padL = this._getLeftPad();
    const padR = o.padding;
    const padTop = typeof o.topPadding === 'number' ? o.topPadding : o.padding;
    const clipRect = { x: padL - 4, y: padTop - 4, w: this.width - padL - padR + 8, h: this.height - padTop - o.padding + 8 };

    // 1. Optional sign zone shading
    if (state.showSignZones && state.fnA) {
      const shadeEnd = state.showFullPreview ? o.xMax : state.currentX;
      this._drawSignZones(state.fnA, shadeEnd, pal);
    }

    // 2. Optional loop range focus shading
    if (state.loopRange) {
      this._drawLoopRange(state.loopRange, pal);
    }

    // 3. Grid and Cartesian axes
    this._drawAxes(pal, state.showGrid !== false, state.constantGuide);

    // 4. Optional Boomwhackers vertical piano keys along left edge
    if (this.pianoAxisVisible || this.referenceC4) {
      this._drawPianoAxis(state.scaleMode, this.referenceC4?0:state.activePianoY, pal);
    }

    // 5. Muted full curve preview
    if (state.showFullPreview !== false) {
      if (state.fnA) {
        this._drawCurve(state.fnA, o.xMin, o.xMax, pal.curve1Dim, 2.2, 0, null, clipRect);
      }
      if (state.fnB) {
        this._drawCurve(state.fnB, o.xMin, o.xMax, pal.curve2Dim, 2.2, 0, state.fnBDashed ? [6, 5] : null, clipRect);
      }
    }

    // 6. Optional horizontal piano key guide f(x) = activePianoY
    if (typeof state.activePianoY === 'number' && state.activePianoY!==state.constantGuide) {
      this._drawPianoGuide(state.activePianoY, state.pianoHits, pal);
    }

    // 7. Vertical scanline guide
    const displayX = state.restingPoint ? 0 : (state.stepSnap && NS.isFiniteReal(state.displayX)) ? state.displayX : state.currentX;
    const scanPx = this.worldToPxX(displayX);
    if (state.showScanline !== false && scanPx >= padL && scanPx <= this.width - padR) {
      ctx.save();
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(scanPx, padTop);
      ctx.lineTo(scanPx, this.height - o.padding);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Optional rate-of-change stairs (Δx = 1)
    if (state.showSteps && state.fnA) {
      this._drawRateOfChangeSteps(state.fnA, state.isPlaying || state.traced ? displayX : o.xMax, pal);
    }

    // 9. Extra reference lines (behind primary active curve)
    if (Array.isArray(state.extraLines) && state.extraLines.length) {
      for (let i = 0; i < state.extraLines.length; i++) {
        const line = state.extraLines[i];
        if (!line || typeof line.fn !== 'function') continue;
        this._drawCurve(
          line.fn,
          o.xMin,
          o.xMax,
          line.color || pal.label,
          2.1,
          0,
          line.dashed ? [6, 5] : null,
          clipRect
        );
      }
    }

    // 9b. Active glowing traced curves
    const traceEnd = state.revealFull ? o.xMax : displayX;
    if (state.fnB) {
      this._drawCurve(state.fnB, o.xMin, traceEnd, pal.curve2, 3.3, 10, state.fnBDashed ? [7, 5] : null, clipRect);
    }
    if (state.fnA) {
      this._drawCurve(state.fnA, o.xMin, traceEnd, pal.curve1, 3.5, 10, null, clipRect, !state.fnB);
    }

    const placedPillRects = [];

    // 9c. Optional vertical line (x = c · non-function demonstration)
    if (state.verticalLine) {
      this._drawVerticalLine(state.verticalLine, clipRect, pal, placedPillRects);
    }

    // 10. Optional Kodaly sketch overlay after reveal
    if (state.userSketch && state.userSketch.length > 1) {
      this._drawUserSketch(state.userSketch, pal, true);
    }

    // 11. Key points, extra line labels, pinned points & intersections
    if (state.showKeyPoints && state.keyPoints) {
      this._drawKeyPoints(state.keyPoints, pal);
    }
    if (Array.isArray(state.extraLines) && state.extraLines.length) {
      this._drawExtraLineLabels(state.extraLines, clipRect, pal, placedPillRects);
    }
    if (Array.isArray(state.pinnedPoints) && state.pinnedPoints.length) {
      this._drawPinnedPoints(state.pinnedPoints, clipRect, pal, placedPillRects);
    }
    if (state.intersections && state.intersections.length) {
      this._drawIntersections(state.intersections, displayX, pal);
    }

    // 12. Duet vertical harmony / acoustic beating bridge between f(x) and g(x)
    if (state.fnA && state.fnB) {
      const yA = state.fnA(displayX);
      const yB = state.fnB(displayX);
      if (NS.isFiniteReal(yA) && NS.isFiniteReal(yB) && Math.abs(yA) <= o.yMax + 0.5 && Math.abs(yB) <= o.yMax + 0.5) {
        const px = this.worldToPxX(displayX);
        const pyA = this.worldToPxY(yA);
        const pyB = this.worldToPxY(yB);
        const dist = Math.abs(yA - yB);
        ctx.save();
        if (dist <= 0.08) {
          ctx.strokeStyle = pal.unisonBridge;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(px, pyA);
          ctx.lineTo(px, pyB);
          ctx.stroke();
        } else if (dist < 0.75) {
          // Subtle wavy beating bridge warning of acoustic beating near unison
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          const steps = 16;
          const phase = (state.time || 0) * 0.025;
          for (let s = 0; s <= steps; s++) {
            const u = s / steps;
            const sy = pyA + (pyB - pyA) * u;
            const sx = px + Math.sin(u * Math.PI * 5 + phase) * 5.5 * Math.sin(u * Math.PI);
            if (s === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        } else {
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(px, pyA);
          ctx.lineTo(px, pyB);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 13. Corner-aware tangent indicator
    if (state.showTangent && state.fnA && !state.fnB) {
      this._drawTangent(state.fnA, displayX, pal);
    }

    // 14. Ripples for earcons & intersections
    this._drawRipples();

    // 15. Glowing tracer orb(s)
    if (state.fnB) {
      const yB = state.fnB(displayX);
      this._drawTracerOrb(displayX, yB, pal.curve2, pal.dotCore);
    }
    if (state.fnA) {
      const yA = state.fnA(displayX);
      this._drawTracerOrb(displayX, yA, pal.curve1, pal.dotCore);
    }

    // Optional reel overlay watermark/title
    if (state.reelOverlay) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = pal.curve1;
      ctx.font = '600 15px "Heebo Variable", sans-serif';
      ctx.direction = 'rtl';
      ctx.fillText(state.reelOverlay.title || '', this.width * 0.5, 10, this.width-28);
      ctx.restore();
    }
  };

  NS.GraphRenderer = GraphRenderer;
})(typeof window !== 'undefined' ? window : globalThis);
