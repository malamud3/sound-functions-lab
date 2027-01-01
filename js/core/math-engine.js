(function (root) {
  'use strict';

  const NS = (root.SoundMath = root.SoundMath || {});

  const C4_HZ = 261.6256;
  const NOTE_NAMES_LATIN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const NOTE_NAMES_HEBREW = ['דו', 'דו#', 'רה', 'רה#', 'מי', 'פה', 'פה#', 'סול', 'סול#', 'לה', 'לה#', 'סי'];
  const MAJOR_OFFSETS = [0, 2, 4, 5, 7, 9, 11];
  const PENTA_OFFSETS = [0, 2, 4, 7, 9];

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function isFiniteReal(v) {
    return typeof v === 'number' && Number.isFinite(v);
  }

  /**
   * Viewport audio bounds to prevent the "flat clamped pitch illusion"
   * when curves leave the visible [-6, 6] window.
   */
  function isInAudibleViewport(y, maxAbs) {
    const limit = typeof maxAbs === 'number' ? maxAbs : 6.25;
    return isFiniteReal(y) && Math.abs(y) <= limit;
  }

  function viewportGainFactor(y) {
    if (!isFiniteReal(y)) return 0;
    const ay = Math.abs(y);
    if (ay <= 5.8) return 1;
    if (ay >= 6.35) return 0;
    return (6.35 - ay) / (6.35 - 5.8);
  }

  /**
   * Map a scale degree (integer or continuous) onto semitones above C4.
   */
  function degreeToSemitones(y, offsets) {
    const len = offsets.length;
    const d = Math.round(y);
    const oct = Math.floor(d / len);
    const rem = ((d % len) + len) % len;
    return oct * 12 + offsets[rem];
  }

  /**
   * Weber-Fechner perceptual pitch mapping with musical scaffolding modes:
   * - 'continuous' (default): one semitone per y unit, including fractional steps
   * - 'major': diatonic C major white keys (0=C4, 1=D4, 2=E4, 3=F4, 4=G4...)
   * - 'pentatonic': C major pentatonic degrees (consonant duet & exploration)
   */
  function yToFrequency(y, scaleMode) {
    const mode = scaleMode || 'continuous';
    const value = isFiniteReal(y) ? y : 0;
    const degree = clamp(value, -9, 9);
    let semitones;
    if (mode === 'major') {
      semitones = degreeToSemitones(degree, MAJOR_OFFSETS);
    } else if (mode === 'pentatonic') {
      semitones = degreeToSemitones(degree, PENTA_OFFSETS);
    } else {
      // Keep the existing ±18-semitone guard outside the audible viewport.
      semitones = clamp(value, -18, 18);
    }
    return C4_HZ * Math.pow(2, semitones / 12);
  }

  function frequencyToY(hz) {
    if (!isFiniteReal(hz) || hz <= 0) return 0;
    // Inverse of the continuous mapping, before limiting the pitch range.
    return 12 * Math.log2(hz / C4_HZ);
  }

  function yToNoteInfo(y, scaleMode) {
    return frequencyToNoteName(yToFrequency(y, scaleMode || 'continuous'));
  }

  function frequencyToNoteName(hz) {
    if (!isFiniteReal(hz) || hz <= 0) {
      return { latin: '—', hebrew: '—', midi: 0, cents: 0 };
    }
    const midiFloat = 69 + 12 * Math.log2(hz / 440);
    const midi = Math.round(midiFloat);
    const cents = Math.round((midiFloat - midi) * 100);
    const noteIndex = ((midi % 12) + 12) % 12;
    const octave = Math.floor(midi / 12) - 1;
    return {
      latin: NOTE_NAMES_LATIN[noteIndex] + octave,
      hebrew: NOTE_NAMES_HEBREW[noteIndex] + octave,
      midi: midi,
      cents: cents
    };
  }

  function formatNumberLTR(num, decimals) {
    if (!isFiniteReal(num)) return 'לא מוגדר';
    const d = typeof decimals === 'number' ? decimals : 2;
    const rounded = Number(num.toFixed(d));
    const safe = Math.abs(rounded) < 1e-9 ? 0 : rounded;
    return String(safe);
  }

  /**
   * Single source of truth for displaying signed numbers with a true typographic minus (−).
   */
  function formatSignedLTR(val, decimals) {
    if (!isFiniteReal(val)) return '—';
    const s = formatNumberLTR(val, decimals);
    return s.startsWith('-') ? '−' + s.slice(1) : s;
  }

  /**
   * Safe recursive-descent math expression parser (no eval / new Function).
   * Supports: +, -, *, /, ^, parentheses, unary +/-, implicit multiplication,
   * constants (pi, e), variable x, functions (sin, cos, tan, abs, sqrt, ln, log, exp, floor, ceil).
   */
  const ALLOWED_FUNCTIONS = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    abs: Math.abs,
    sqrt: function (v) { return v < 0 ? NaN : Math.sqrt(v); },
    ln: function (v) { return v <= 0 ? NaN : Math.log(v); },
    log: function (v) { return v <= 0 ? NaN : Math.log10(v); },
    exp: Math.exp,
    floor: Math.floor,
    ceil: Math.ceil
  };

  const ALLOWED_CONSTANTS = {
    pi: Math.PI,
    e: Math.E
  };

  function normalizeExpression(expr) {
    return String(expr || '')
      .trim()
      .replace(/−|–|—/g, '-')
      .replace(/×|·/g, '*')
      .replace(/÷/g, '/')
      .replace(/π/g, 'pi')
      .replace(/²/g, '^2')
      .replace(/³/g, '^3')
      .replace(/√/g, 'sqrt')
      .replace(/\s+/g, '')
      .toLowerCase();
  }

  function tokenize(str) {
    const tokens = [];
    let i = 0;
    while (i < str.length) {
      const ch = str[i];
      if ((ch >= '0' && ch <= '9') || ch === '.') {
        let numStr = '';
        let dotCount = 0;
        while (i < str.length && ((str[i] >= '0' && str[i] <= '9') || str[i] === '.')) {
          if (str[i] === '.') {
            dotCount++;
            if (dotCount > 1) throw new Error('מספר עשרוני לא תקין');
          }
          numStr += str[i++];
        }
        tokens.push({ type: 'num', value: parseFloat(numStr) });
      } else if (ch >= 'a' && ch <= 'z') {
        let id = '';
        while (i < str.length && str[i] >= 'a' && str[i] <= 'z') {
          id += str[i++];
        }
        // Split implicit multiplication like 'ax' or 'xe' when id isn't a known identifier
        if (id === 'x' || Object.prototype.hasOwnProperty.call(ALLOWED_FUNCTIONS, id) || Object.prototype.hasOwnProperty.call(ALLOWED_CONSTANTS, id)) {
          tokens.push({ type: 'id', value: id });
        } else if (id.length > 1 && id[0] === 'x') {
          // e.g. xsin(...)
          tokens.push({ type: 'id', value: 'x' });
          const rest = id.slice(1);
          if (Object.prototype.hasOwnProperty.call(ALLOWED_FUNCTIONS, rest) || Object.prototype.hasOwnProperty.call(ALLOWED_CONSTANTS, rest)) {
            tokens.push({ type: 'id', value: rest });
          } else {
            throw new Error('מזהה לא מוכר: ' + id);
          }
        } else if (
          id.endsWith('x') &&
          (Object.prototype.hasOwnProperty.call(ALLOWED_CONSTANTS, id.slice(0, -1)) ||
            Object.prototype.hasOwnProperty.call(ALLOWED_FUNCTIONS, id.slice(0, -1)))
        ) {
          tokens.push({ type: 'id', value: id.slice(0, -1) });
          tokens.push({ type: 'id', value: 'x' });
        } else {
          throw new Error('פונקציה או מזהה לא מוכרים: ' + id);
        }
      } else if ('+-*/^'.indexOf(ch) !== -1) {
        tokens.push({ type: 'op', value: ch });
        i++;
      } else if (ch === '(' || ch === ')') {
        tokens.push({ type: 'paren', value: ch });
        i++;
      } else if (ch === '|') {
        tokens.push({ type: 'bar', value: '|' });
        i++;
      } else {
        throw new Error('תו לא נתמך בביטוי: ' + ch);
      }
    }

    // Rewrite simple balanced |...| pairs into abs(...)
    const normalized = [];
    const barStack = [];
    for (let k = 0; k < tokens.length; k++) {
      const t = tokens[k];
      if (t.type === 'bar') {
        const prev = normalized[normalized.length - 1];
        const canClose =
          barStack.length > 0 &&
          prev &&
          (prev.type === 'num' ||
            (prev.type === 'id' && (prev.value === 'x' || Object.prototype.hasOwnProperty.call(ALLOWED_CONSTANTS, prev.value))) ||
            (prev.type === 'paren' && prev.value === ')'));
        if (canClose) {
          barStack.pop();
          normalized.push({ type: 'paren', value: ')' });
        } else {
          barStack.push(true);
          normalized.push({ type: 'id', value: 'abs' });
          normalized.push({ type: 'paren', value: '(' });
        }
      } else {
        normalized.push(t);
      }
    }
    if (barStack.length > 0) throw new Error('סימן ערך מוחלט | לא סגור');

    // Insert implicit multiplication tokens
    const withMul = [];
    for (let k = 0; k < normalized.length; k++) {
      const curr = normalized[k];
      if (withMul.length > 0) {
        const prev = withMul[withMul.length - 1];
        const prevIsValue =
          prev.type === 'num' ||
          (prev.type === 'paren' && prev.value === ')') ||
          (prev.type === 'id' && !Object.prototype.hasOwnProperty.call(ALLOWED_FUNCTIONS, prev.value));
        const currStartsValue =
          curr.type === 'num' ||
          curr.type === 'id' ||
          (curr.type === 'paren' && curr.value === '(');
        if (prevIsValue && currStartsValue) {
          withMul.push({ type: 'op', value: '*', implicit: true });
        }
      }
      withMul.push(curr);
    }

    return withMul;
  }

  function parseToAST(tokens) {
    let pos = 0;

    function peek() {
      return tokens[pos] || null;
    }

    function consume() {
      return tokens[pos++];
    }

    function parseExpression() {
      let node = parseTerm();
      while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseTerm();
        node = { type: 'bin', op: op, left: node, right: right };
      }
      return node;
    }

    function parseTerm() {
      let node = parseUnary();
      while (peek() && peek().type === 'op' && (peek().value === '*' || peek().value === '/')) {
        const op = consume().value;
        const right = parseUnary();
        node = { type: 'bin', op: op, left: node, right: right };
      }
      return node;
    }

    function parseUnary() {
      if (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const operand = parseUnary();
        return op === '-' ? { type: 'neg', operand: operand } : operand;
      }
      return parsePower();
    }

    function parsePower() {
      let base = parsePrimary();
      if (peek() && peek().type === 'op' && peek().value === '^') {
        consume();
        // Right associative exponent, supports unary minus in exponent like e^-x
        const exp = parseUnary();
        base = { type: 'bin', op: '^', left: base, right: exp };
      }
      return base;
    }

    function parsePrimary() {
      const t = peek();
      if (!t) throw new Error('הביטוי נגמר מוקדם מדי');
      if (t.type === 'num') {
        consume();
        return { type: 'num', value: t.value };
      }
      if (t.type === 'id') {
        consume();
        if (t.value === 'x') return { type: 'var' };
        if (Object.prototype.hasOwnProperty.call(ALLOWED_CONSTANTS, t.value)) {
          return { type: 'num', value: ALLOWED_CONSTANTS[t.value] };
        }
        if (Object.prototype.hasOwnProperty.call(ALLOWED_FUNCTIONS, t.value)) {
          const next = peek();
          if (next && next.type === 'paren' && next.value === '(') {
            consume();
            const arg = parseExpression();
            const close = consume();
            if (!close || close.type !== 'paren' || close.value !== ')') {
              throw new Error('חסר סוגר סוגר ")"');
            }
            return { type: 'call', fn: t.value, arg: arg };
          }
          // Allow shorthand like sin x, cos 2x, sin x^2, sin -x
          let arg = parseUnary();
          while (peek() && peek().type === 'op' && peek().value === '*' && peek().implicit) {
            consume();
            arg = { type: 'bin', op: '*', left: arg, right: parsePower() };
          }
          return { type: 'call', fn: t.value, arg: arg };
        }
        throw new Error('מזהה לא תקין: ' + t.value);
      }
      if (t.type === 'paren' && t.value === '(') {
        consume();
        const node = parseExpression();
        const close = consume();
        if (!close || close.type !== 'paren' || close.value !== ')') {
          throw new Error('חסר סוגר סוגר ")"');
        }
        return node;
      }
      throw new Error('אופרטור או תו לא צפוי: ' + t.value);
    }

    const ast = parseExpression();
    if (pos < tokens.length) {
      throw new Error('תווים מיותרים בסוף הביטוי: ' + tokens[pos].value);
    }
    return ast;
  }

  function evalAST(node, x) {
    switch (node.type) {
      case 'num': return node.value;
      case 'var': return x;
      case 'neg': return -evalAST(node.operand, x);
      case 'call': {
        const argVal = evalAST(node.arg, x);
        if (!isFiniteReal(argVal)) return NaN;
        const result = ALLOWED_FUNCTIONS[node.fn](argVal);
        return isFiniteReal(result) ? result : NaN;
      }
      case 'bin': {
        const l = evalAST(node.left, x);
        const r = evalAST(node.right, x);
        if (!isFiniteReal(l) || !isFiniteReal(r)) return NaN;
        let out;
        switch (node.op) {
          case '+': out = l + r; break;
          case '-': out = l - r; break;
          case '*': out = l * r; break;
          case '/': out = Math.abs(r) < 1e-12 ? NaN : l / r; break;
          case '^': out = Math.pow(l, r); break;
          default: return NaN;
        }
        return isFiniteReal(out) ? out : NaN;
      }
      default:
        return NaN;
    }
  }

  function parseCustomExpression(exprStr) {
    const cleaned = normalizeExpression(exprStr);
    if (!cleaned) {
      return { ok: false, error: 'אנא הזינו ביטוי מתמטי (למשל: 2x - 1 או x*sin(6/x))' };
    }
    try {
      const tokens = tokenize(cleaned);
      if (!tokens.length) {
        return { ok: false, error: 'ביטוי ריק' };
      }
      const ast = parseToAST(tokens);
      const fn = function (x) {
        const v = evalAST(ast, x);
        return isFiniteReal(v) ? v : NaN;
      };
      // Smoke test
      fn(1);
      return { ok: true, fn: fn, normalized: cleaned };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : 'שגיאה בפענוח הביטוי' };
    }
  }

  /**
   * Evaluate built-in preset functions.
   */
  function evaluatePreset(presetId, params, x) {
    const p = params || {};
    let y = NaN;
    switch (presetId) {
      case 'constant':
        y = typeof p.c === 'number' ? p.c : 2;
        break;
      case 'linear_inc':
      case 'linear_dec':
      case 'linear':
        y = (typeof p.m === 'number' ? p.m : 1) * x + (typeof p.b === 'number' ? p.b : 0);
        break;
      case 'step': {
        const a = typeof p.a === 'number' ? p.a : 1;
        const k = typeof p.k === 'number' ? p.k : 0;
        y = a * Math.floor(x) + k;
        break;
      }
      case 'quadratic': {
        const a = typeof p.a === 'number' ? p.a : 0.5;
        const h = typeof p.p === 'number' ? p.p : 0;
        const k = typeof p.k === 'number' ? p.k : 0;
        y = a * Math.pow(x - h, 2) + k;
        break;
      }
      case 'abs': {
        const a = typeof p.a === 'number' ? p.a : 1;
        const h = typeof p.p === 'number' ? p.p : 0;
        const k = typeof p.k === 'number' ? p.k : 0;
        y = a * Math.abs(x - h) + k;
        break;
      }
      case 'cubic': {
        const a = typeof p.a === 'number' ? p.a : 0.15;
        const k = typeof p.k === 'number' ? p.k : 0;
        y = a * Math.pow(x, 3) + k;
        break;
      }
      case 'sine': {
        const A = typeof p.A === 'number' ? p.A : 2.5;
        const w = typeof p.w === 'number' ? p.w : 1;
        const k = typeof p.k === 'number' ? p.k : 0;
        y = A * Math.sin(w * x) + k;
        break;
      }
      case 'exp': {
        const a = typeof p.a === 'number' ? p.a : 1;
        const b = typeof p.b === 'number' ? p.b : 1.5;
        const k = typeof p.k === 'number' ? p.k : 0;
        if (b <= 0) return NaN;
        y = a * Math.pow(b, x) + k;
        break;
      }
      case 'ln': {
        const a = typeof p.a === 'number' ? p.a : 2;
        const k = typeof p.k === 'number' ? p.k : 0;
        if (x <= 0) return NaN;
        y = a * Math.log(x) + k;
        break;
      }
      case 'reciprocal': {
        const a = typeof p.a === 'number' ? p.a : 2;
        const k = typeof p.k === 'number' ? p.k : 0;
        if (x === 0) return NaN;
        y = a / x + k;
        break;
      }
      case 'tan': {
        const a = typeof p.a === 'number' ? p.a : 1;
        const w = typeof p.w === 'number' ? p.w : 0.6;
        const cosVal = Math.cos(w * x);
        if (Math.abs(cosVal) < 1e-12) return NaN;
        y = a * Math.tan(w * x);
        break;
      }
      case 'wiggle': {
        const a = typeof p.a === 'number' ? p.a : 1;
        const w = typeof p.w === 'number' ? p.w : 6;
        if (x === 0) return 0; // Continuous extension at the origin, explicitly labelled in the lesson.
        y = a * x * Math.sin(w / x);
        break;
      }
      default:
        y = NaN;
    }
    return isFiniteReal(y) ? y : NaN;
  }

  function makePresetFn(presetId, params) {
    if (presetId === 'custom') {
      const parsed = parseCustomExpression((params && params.expr) || 'x^2');
      return parsed.ok ? parsed.fn : function () { return NaN; };
    }
    const snapshot = Object.assign({}, params);
    return function (x) {
      return evaluatePreset(presetId, snapshot, x);
    };
  }

  function numericalDerivative(fn, x, h) {
    const step = typeof h === 'number' ? h : 1e-3;
    const yR = fn(x + step);
    const yL = fn(x - step);
    const yC = fn(x);
    if (isFiniteReal(yR) && isFiniteReal(yL)) {
      const slope = (yR - yL) / (2 * step);
      return isFiniteReal(slope) ? slope : NaN;
    }
    if (isFiniteReal(yR) && isFiniteReal(yC)) {
      const slope = (yR - yC) / step;
      return isFiniteReal(slope) ? slope : NaN;
    }
    if (isFiniteReal(yC) && isFiniteReal(yL)) {
      const slope = (yC - yL) / step;
      return isFiniteReal(slope) ? slope : NaN;
    }
    return NaN;
  }

  function checkExactCorner(fn, t) {
    const hSmall = 0.002;
    const hWide = 0.028;
    const yC = fn(t);
    const yLS = fn(t - hSmall);
    const yRS = fn(t + hSmall);
    const yLW = fn(t - hWide);
    const yRW = fn(t + hWide);
    if (!isFiniteReal(yC) || !isFiniteReal(yLS) || !isFiniteReal(yRS) || !isFiniteReal(yLW) || !isFiniteReal(yRW)) {
      return null;
    }
    if (Math.abs(yRS - yLS) > 0.25 || Math.abs(yRW - yLW) >= 4.5) {
      return null;
    }
    const dLS = (yC - yLS) / hSmall;
    const dRS = (yRS - yC) / hSmall;
    const dLW = (yC - yLW) / hWide;
    const dRW = (yRW - yC) / hWide;
    if (
      Math.abs(dRW - dLW) > 0.45 &&
      Math.abs(dRS - dLS) > 0.35 &&
      Math.abs(dRS - dLS) / Math.max(0.1, Math.abs(dRW - dLW)) > 0.55
    ) {
      return { kind: 'corner', dLeft: dLW, dRight: dRW, slope: NaN, cornerX: t };
    }
    return null;
  }

  /**
   * Detect non-differentiable corners (e.g. |x| at x=0) and step jumps (e.g. floor(x))
   * so we never draw a misleading flat tangent line or report slope = 0 at a sharp cusp.
   */
  function analyzeDerivative(fn, x) {
    const yC = fn(x);
    if (!isFiniteReal(yC)) {
      return { kind: 'undefined', slope: NaN };
    }
    const hSmall = 0.002;
    const yLS = fn(x - hSmall);
    const yRS = fn(x + hSmall);
    if (!isFiniteReal(yLS) || !isFiniteReal(yRS)) {
      const d = numericalDerivative(fn, x, 0.003);
      return isFiniteReal(d) ? { kind: 'smooth', slope: d } : { kind: 'undefined', slope: NaN };
    }
    if (Math.abs(yRS - yLS) > 0.25) {
      return { kind: 'jump', slope: NaN };
    }
    const exact = checkExactCorner(fn, x);
    if (exact) return exact;

    // Small neighborhood snap so mouse scrubbing near a cusp (e.g. |x|) reliably detects the corner
    const r = 0.14;
    const yLOuter = fn(x - r);
    const yLInner = fn(x - r + hSmall);
    const yRInner = fn(x + r - hSmall);
    const yROuter = fn(x + r);
    if (
      isFiniteReal(yLOuter) && isFiniteReal(yLInner) &&
      isFiniteReal(yRInner) && isFiniteReal(yROuter) &&
      !isDiscontinuous(fn, x - r, x + r, yLOuter, yROuter, 4.5)
    ) {
      const dLeftFar = (yLInner - yLOuter) / hSmall;
      const dRightFar = (yROuter - yRInner) / hSmall;
      if (Math.abs(dRightFar - dLeftFar) > 0.5) {
        const targetSlope = (dLeftFar + dRightFar) * 0.5;
        let lo = x - r;
        let hi = x + r;
        const dLo = numericalDerivative(fn, lo, 0.001) - targetSlope;
        const dHi = numericalDerivative(fn, hi, 0.001) - targetSlope;
        if (isFiniteReal(dLo) && isFiniteReal(dHi) && dLo * dHi < 0) {
          for (let i = 0; i < 14; i++) {
            const mid = (lo + hi) * 0.5;
            const dMid = numericalDerivative(fn, mid, 0.001) - targetSlope;
            if (!isFiniteReal(dMid)) break;
            if (dLo * dMid <= 0) {
              hi = mid;
            } else {
              lo = mid;
            }
          }
          const tStar = (lo + hi) * 0.5;
          const snapped = checkExactCorner(fn, tStar);
          if (snapped) return snapped;
        }
      }
    }

    const slope = numericalDerivative(fn, x, 0.003);
    return isFiniteReal(slope) ? { kind: 'smooth', slope: slope } : { kind: 'undefined', slope: NaN };
  }

  function findHorizontalHits(fn, targetY, xMin, xMax) {
    return findIntersections(fn, function () { return targetY; }, xMin, xMax);
  }

  function isDiscontinuous(fn, xPrev, xCurr, yPrev, yCurr, maxJump) {
    if (!isFiniteReal(yPrev) || !isFiniteReal(yCurr)) return true;
    const limit = typeof maxJump === 'number' ? maxJump : 7;
    const diff = Math.abs(yCurr - yPrev);
    if (diff > limit) return true;
    // Detect asymptote sign flip where midpoint diverges or is undefined
    if (diff > 3.5 && yPrev * yCurr < 0) {
      const mid = fn((xPrev + xCurr) * 0.5);
      if (!isFiniteReal(mid) || Math.abs(mid) > Math.max(Math.abs(yPrev), Math.abs(yCurr)) * 1.35) {
        return true;
      }
    }
    return false;
  }

  function dedupePoints(pts, minDist) {
    const sorted = pts.slice().sort(function (a, b) { return a.x - b.x; });
    const out = [];
    for (let i = 0; i < sorted.length; i++) {
      const p = sorted[i];
      if (!out.length || Math.abs(p.x - out[out.length - 1].x) > minDist) {
        out.push(p);
      }
    }
    return out;
  }

  function bisectRoot(diffFn, a, b, iters) {
    let lo = a;
    let hi = b;
    let fLo = diffFn(lo);
    let fHi = diffFn(hi);
    if (!isFiniteReal(fLo) || !isFiniteReal(fHi)) return null;
    if (Math.abs(fLo) < 1e-6) return lo;
    if (Math.abs(fHi) < 1e-6) return hi;
    if (fLo * fHi > 0) return null;
    const n = iters || 26;
    for (let i = 0; i < n; i++) {
      const mid = (lo + hi) * 0.5;
      const fMid = diffFn(mid);
      if (!isFiniteReal(fMid)) return null;
      if (Math.abs(fMid) < 1e-7) return mid;
      if (fLo * fMid <= 0) {
        hi = mid;
        fHi = fMid;
      } else {
        lo = mid;
        fLo = fMid;
      }
    }
    return (lo + hi) * 0.5;
  }

  function findKeyPoints(fn, xMin, xMax, samples) {
    const lo = typeof xMin === 'number' ? xMin : -6;
    const hi = typeof xMax === 'number' ? xMax : 6;
    const N = typeof samples === 'number' ? samples : 960;
    const dx = (hi - lo) / N;

    const roots = [];
    const extrema = [];

    let prevX = lo;
    let prevY = fn(lo);
    let prevD = numericalDerivative(fn, lo, 0.004);
    let lastSignD = isFiniteReal(prevD) && Math.abs(prevD) > 1e-4 ? Math.sign(prevD) : 0;
    let lastSignX = lo;

    for (let i = 1; i <= N; i++) {
      const x = lo + i * dx;
      const y = fn(x);
      const d = numericalDerivative(fn, x, 0.004);

      if (isFiniteReal(prevY) && isFiniteReal(y) && !isDiscontinuous(fn, prevX, x, prevY, y, 4.5)) {
        if (Math.abs(y) < 1e-6) {
          // Accept isolated crossings and touching roots (x², |x|), skip flat zero plateaus (floor(x) on [0,1))
          const yL = fn(x - 0.06);
          const yR = fn(x + 0.06);
          if (isFiniteReal(yL) && isFiniteReal(yR) && Math.abs(yL) > 1e-4 && Math.abs(yR) > 1e-4) {
            roots.push({ x: x, y: 0 });
          }
        } else if (prevY * y < 0) {
          const rx = bisectRoot(fn, prevX, x, 24);
          if (rx !== null) {
            const ry = fn(rx);
            if (isFiniteReal(ry) && Math.abs(ry) < 0.08) {
              roots.push({ x: rx, y: 0 });
            }
          }
        }
      }

      // Local extrema via derivative sign transition (including exact hits d === 0 and sharp corners like |x|)
      if (isFiniteReal(y) && Math.abs(y) < 15 && isFiniteReal(prevY) && Math.abs(prevY) < 15 && !isDiscontinuous(fn, prevX, x, prevY, y, 2.5)) {
        const currSignD = isFiniteReal(d) && Math.abs(d) > 1e-4 ? Math.sign(d) : 0;
        if (currSignD !== 0) {
          if (lastSignD !== 0 && currSignD !== lastSignD && (x - lastSignX) < 0.25) {
            const type = lastSignD > 0 && currSignD < 0 ? 'max' : 'min';
            const ex = bisectRoot(function (t) { return numericalDerivative(fn, t, 0.002); }, lastSignX, x, 18);
            const bestX = ex !== null ? ex : (lastSignX + x) * 0.5;
            const bestY = fn(bestX);
            if (isFiniteReal(bestY) && Math.abs(bestY) <= 12) {
              const yL = fn(bestX - 0.06);
              const yR = fn(bestX + 0.06);
              if (isFiniteReal(yL) && isFiniteReal(yR)) {
                if ((type === 'max' && bestY >= yL - 1e-4 && bestY >= yR - 1e-4 && (bestY > yL + 1e-4 || bestY > yR + 1e-4)) ||
                    (type === 'min' && bestY <= yL + 1e-4 && bestY <= yR + 1e-4 && (bestY < yL - 1e-4 || bestY < yR - 1e-4))) {
                  extrema.push({ x: bestX, y: bestY, type: type });
                }
              }
            }
          }
          lastSignD = currSignD;
          lastSignX = x;
        }
      } else {
        lastSignD = 0;
      }

      prevX = x;
      prevY = y;
      prevD = d;
    }

    // Catch shifted touching roots (e.g. 0.5*(x - 0.33)^2) whose vertex lies between sample points
    for (let i = 0; i < extrema.length; i++) {
      const ex = extrema[i];
      if (Math.abs(ex.y) < 0.02) {
        const yL = fn(ex.x - 0.06);
        const yR = fn(ex.x + 0.06);
        if (isFiniteReal(yL) && isFiniteReal(yR) && Math.abs(yL) > 1e-4 && Math.abs(yR) > 1e-4) {
          roots.push({ x: ex.x, y: 0 });
        }
      }
    }

    const y0 = fn(0);
    const yIntercept = isFiniteReal(y0) && lo <= 0 && hi >= 0 && Math.abs(y0) <= 20 ? { x: 0, y: y0 } : null;

    return {
      roots: dedupePoints(roots, 0.16).slice(0, 12),
      yIntercept: yIntercept,
      extrema: dedupePoints(extrema, 0.16).slice(0, 10)
    };
  }

  function findIntersections(fnA, fnB, xMin, xMax, samples) {
    const lo = typeof xMin === 'number' ? xMin : -6;
    const hi = typeof xMax === 'number' ? xMax : 6;
    const N = typeof samples === 'number' ? samples : 1200;
    const dx = (hi - lo) / N;

    function diff(x) {
      const a = fnA(x);
      const b = fnB(x);
      if (!isFiniteReal(a) || !isFiniteReal(b)) return NaN;
      return a - b;
    }

    const pts = [];
    let prevX = lo;
    let prevDiff = diff(lo);
    let prevAbs = Math.abs(prevDiff);
    let prev2Abs = NaN;

    for (let i = 1; i <= N; i++) {
      const x = lo + i * dx;
      const d = diff(x);
      const a = Math.abs(d);

      if (isFiniteReal(prevDiff) && isFiniteReal(d)) {
        const yA1 = fnA(prevX), yA2 = fnA(x);
        const yB1 = fnB(prevX), yB2 = fnB(x);
        const disc = isDiscontinuous(fnA, prevX, x, yA1, yA2, 5) || isDiscontinuous(fnB, prevX, x, yB1, yB2, 5);

        if (!disc) {
          if (Math.abs(d) < 1e-4) {
            const y = fnA(x);
            if (isFiniteReal(y) && Math.abs(y) <= 10) pts.push({ x: x, y: y });
          } else if (prevDiff * d < 0) {
            const rx = bisectRoot(diff, prevX, x, 26);
            if (rx !== null) {
              const ry = (fnA(rx) + fnB(rx)) * 0.5;
              if (isFiniteReal(ry) && Math.abs(ry) <= 10 && Math.abs(diff(rx)) < 0.05) {
                pts.push({ x: rx, y: ry });
              }
            }
          } else if (
            isFiniteReal(prev2Abs) &&
            prevAbs <= prev2Abs &&
            prevAbs <= a &&
            prevAbs < 0.03
          ) {
            // Tangent intersection where curves touch without crossing
            const ry = (fnA(prevX) + fnB(prevX)) * 0.5;
            if (isFiniteReal(ry) && Math.abs(ry) <= 10) {
              pts.push({ x: prevX, y: ry });
            }
          }
        }
      }

      prev2Abs = prevAbs;
      prevAbs = a;
      prevDiff = d;
      prevX = x;
    }

    return dedupePoints(pts, 0.1).slice(0, 12);
  }

  function computeRMS(fnA, fnB, xMin, xMax, samples) {
    const lo = typeof xMin === 'number' ? xMin : -4.5;
    const hi = typeof xMax === 'number' ? xMax : 4.5;
    const N = typeof samples === 'number' ? samples : 180;
    let sumSq = 0;
    let count = 0;
    for (let i = 0; i <= N; i++) {
      const x = lo + (i / N) * (hi - lo);
      const a = fnA(x);
      const b = fnB(x);
      if (isFiniteReal(a) && isFiniteReal(b)) {
        const diff = clamp(a, -9, 9) - clamp(b, -9, 9);
        sumSq += diff * diff;
        count++;
      }
    }
    if (count === 0) return Infinity;
    return Math.sqrt(sumSq / count);
  }

  function rmsToAccuracyPct(rms) {
    if (!isFiniteReal(rms)) return 0;
    // RMS 0 -> 100%, RMS 0.1 -> ~97%, RMS 1.0 -> ~70%, RMS >= 3.5 -> 0%
    const pct = Math.round(100 * Math.exp(-0.36 * rms * rms));
    return clamp(pct, 0, 100);
  }

  /**
   * Build crisp HTML equation markup for a preset and its current parameters.
   * Always rendered inside LTR isolated container.
   */
  function fmtCoeff(val, isFirst) {
    const r = Number(val.toFixed(2));
    if (Math.abs(r) < 1e-9) return '';
    const absStr = formatNumberLTR(Math.abs(r), 2);
    if (isFirst) return r < 0 ? '−' + absStr : absStr;
    return r < 0 ? ' − ' + absStr : ' + ' + absStr;
  }

  function formatParamLinear(val) {
    const r = Number(val.toFixed(2));
    if (Math.abs(r) < 1e-9) return '';
    return (r < 0 ? ' − ' : ' + ') + formatNumberLTR(Math.abs(r), 2);
  }

  function formatFactorX(p) {
    const r = Number(p.toFixed(2));
    if (Math.abs(r) < 1e-9) return 'x';
    if (r > 0) return '(x − ' + formatNumberLTR(r, 2) + ')';
    return '(x + ' + formatNumberLTR(Math.abs(r), 2) + ')';
  }

  function formatPresetEquationHTML(presetId, params, fnLabel) {
    const label = fnLabel || 'f';
    const p = params || {};
    const wrap = function (body) {
      return '<span class="eq-fn">' + label + '(x)</span> = ' + body;
    };

    switch (presetId) {
      case 'constant':
        return wrap('<span class="eq-p1">' + formatSignedLTR(p.c ?? 2, 2) + '</span>');

      case 'linear_inc':
      case 'linear_dec':
      case 'linear': {
        const m = Number((p.m ?? 1).toFixed(2));
        const b = Number((p.b ?? 0).toFixed(2));
        let expr = '';
        if (Math.abs(m) < 1e-9) {
          expr = '<span class="eq-p2">' + formatSignedLTR(b, 2) + '</span>';
        } else {
          const mPart =
            Math.abs(m - 1) < 1e-9 ? 'x' :
            Math.abs(m + 1) < 1e-9 ? '−x' :
            '<span class="eq-p1">' + formatSignedLTR(m, 2) + '</span>x';
          const bPart = Math.abs(b) < 1e-9 ? '' : '<span class="eq-p2">' + formatParamLinear(b) + '</span>';
          expr = mPart + bPart;
        }
        return wrap(expr);
      }

      case 'step': {
        const a = Number((p.a ?? 1).toFixed(2));
        const k = Number((p.k ?? 0).toFixed(2));
        if (Math.abs(a) < 1e-9) return wrap('<span class="eq-p2">' + formatSignedLTR(k, 2) + '</span>');
        const aPart = Math.abs(a - 1) < 1e-9 ? '' : Math.abs(a + 1) < 1e-9 ? '−' : '<span class="eq-p1">' + formatSignedLTR(a, 2) + '</span>';
        const kPart = Math.abs(k) < 1e-9 ? '' : '<span class="eq-p2">' + formatParamLinear(k) + '</span>';
        return wrap(aPart + '⌊x⌋' + kPart);
      }

      case 'quadratic': {
        const a = Number((p.a ?? 0.5).toFixed(2));
        const h = Number((p.p ?? 0).toFixed(2));
        const k = Number((p.k ?? 0).toFixed(2));
        if (Math.abs(a) < 1e-9) return wrap('<span class="eq-p3">' + formatSignedLTR(k, 2) + '</span>');
        const aPart = Math.abs(a - 1) < 1e-9 ? '' : Math.abs(a + 1) < 1e-9 ? '−' : '<span class="eq-p1">' + formatSignedLTR(a, 2) + '</span>';
        const xPart = '<span class="eq-p2">' + formatFactorX(h) + '</span><sup>2</sup>';
        const kPart = Math.abs(k) < 1e-9 ? '' : '<span class="eq-p3">' + formatParamLinear(k) + '</span>';
        return wrap(aPart + xPart + kPart);
      }

      case 'abs': {
        const a = Number((p.a ?? 1).toFixed(2));
        const h = Number((p.p ?? 0).toFixed(2));
        const k = Number((p.k ?? 0).toFixed(2));
        if (Math.abs(a) < 1e-9) return wrap('<span class="eq-p3">' + formatSignedLTR(k, 2) + '</span>');
        const aPart = Math.abs(a - 1) < 1e-9 ? '' : Math.abs(a + 1) < 1e-9 ? '−' : '<span class="eq-p1">' + formatSignedLTR(a, 2) + '</span>';
        const inside = Math.abs(h) < 1e-9 ? 'x' : (h > 0 ? 'x − ' + formatNumberLTR(h, 2) : 'x + ' + formatNumberLTR(Math.abs(h), 2));
        const kPart = Math.abs(k) < 1e-9 ? '' : '<span class="eq-p3">' + formatParamLinear(k) + '</span>';
        return wrap(aPart + '|<span class="eq-p2">' + inside + '</span>|' + kPart);
      }

      case 'cubic': {
        const a = Number((p.a ?? 0.15).toFixed(2));
        const k = Number((p.k ?? 0).toFixed(2));
        if (Math.abs(a) < 1e-9) return wrap('<span class="eq-p2">' + formatSignedLTR(k, 2) + '</span>');
        const aPart = Math.abs(a - 1) < 1e-9 ? '' : Math.abs(a + 1) < 1e-9 ? '−' : '<span class="eq-p1">' + formatSignedLTR(a, 2) + '</span>';
        const kPart = Math.abs(k) < 1e-9 ? '' : '<span class="eq-p2">' + formatParamLinear(k) + '</span>';
        return wrap(aPart + 'x<sup>3</sup>' + kPart);
      }

      case 'sine': {
        const A = Number((p.A ?? 2.5).toFixed(2));
        const w = Number((p.w ?? 1).toFixed(2));
        const k = Number((p.k ?? 0).toFixed(2));
        if (Math.abs(A) < 1e-9) return wrap('<span class="eq-p3">' + formatSignedLTR(k, 2) + '</span>');
        const APart = Math.abs(A - 1) < 1e-9 ? '' : Math.abs(A + 1) < 1e-9 ? '−' : '<span class="eq-p1">' + formatSignedLTR(A, 2) + '</span>';
        const wPart = Math.abs(w - 1) < 1e-9 ? '' : Math.abs(w + 1) < 1e-9 ? '−' : '<span class="eq-p2">' + formatSignedLTR(w, 2) + '</span>';
        const kPart = Math.abs(k) < 1e-9 ? '' : '<span class="eq-p3">' + formatParamLinear(k) + '</span>';
        return wrap(APart + 'sin(' + wPart + 'x)' + kPart);
      }

      case 'exp': {
        const a = Number((p.a ?? 1).toFixed(2));
        const b = Number((p.b ?? 1.5).toFixed(2));
        const k = Number((p.k ?? 0).toFixed(2));
        if (Math.abs(a) < 1e-9) return wrap('<span class="eq-p3">' + formatSignedLTR(k, 2) + '</span>');
        const aPart = Math.abs(a - 1) < 1e-9 ? '' : Math.abs(a + 1) < 1e-9 ? '−' : '<span class="eq-p1">' + formatSignedLTR(a, 2) + '</span>·';
        const bStr = Math.abs(b - Math.E) < 0.03 ? 'e' : formatSignedLTR(b, 2);
        const kPart = Math.abs(k) < 1e-9 ? '' : '<span class="eq-p3">' + formatParamLinear(k) + '</span>';
        return wrap(aPart + '<span class="eq-p2">' + bStr + '</span><sup>x</sup>' + kPart);
      }

      case 'ln': {
        const a = Number((p.a ?? 2).toFixed(2));
        const k = Number((p.k ?? 0).toFixed(2));
        if (Math.abs(a) < 1e-9) return wrap('<span class="eq-p2">' + formatSignedLTR(k, 2) + '</span>');
        const aPart = Math.abs(a - 1) < 1e-9 ? '' : Math.abs(a + 1) < 1e-9 ? '−' : '<span class="eq-p1">' + formatSignedLTR(a, 2) + '</span>';
        const kPart = Math.abs(k) < 1e-9 ? '' : '<span class="eq-p2">' + formatParamLinear(k) + '</span>';
        return wrap(aPart + 'ln(x)' + kPart);
      }

      case 'reciprocal': {
        const a = Number((p.a ?? 2).toFixed(2));
        const k = Number((p.k ?? 0).toFixed(2));
        if (Math.abs(a) < 1e-9) return wrap('<span class="eq-p2">' + formatSignedLTR(k, 2) + '</span>');
        const kPart = Math.abs(k) < 1e-9 ? '' : '<span class="eq-p2">' + formatParamLinear(k) + '</span>';
        return wrap('<span class="eq-frac"><span class="num eq-p1">' + formatSignedLTR(a, 2) + '</span><span class="den">x</span></span>' + kPart);
      }

      case 'tan': {
        const a = Number((p.a ?? 1).toFixed(2));
        const w = Number((p.w ?? 0.6).toFixed(2));
        if (Math.abs(a) < 1e-9) return wrap('<span class="eq-p1">0</span>');
        const aPart = Math.abs(a - 1) < 1e-9 ? '' : Math.abs(a + 1) < 1e-9 ? '−' : '<span class="eq-p1">' + formatSignedLTR(a, 2) + '</span>';
        const wPart = Math.abs(w - 1) < 1e-9 ? '' : Math.abs(w + 1) < 1e-9 ? '−' : '<span class="eq-p2">' + formatSignedLTR(w, 2) + '</span>';
        return wrap(aPart + 'tan(' + wPart + 'x)');
      }

      case 'wiggle': {
        const a = Number((p.a ?? 1).toFixed(2));
        const w = Number((p.w ?? 6).toFixed(2));
        if (Math.abs(a) < 1e-9) return wrap('<span class="eq-p1">0</span>');
        const aPart = Math.abs(a - 1) < 1e-9 ? '' : Math.abs(a + 1) < 1e-9 ? '−' : '<span class="eq-p1">' + formatSignedLTR(a, 2) + '</span>';
        return wrap(aPart + 'x·sin<span class="eq-paren">(</span><span class="eq-frac"><span class="num eq-p2">' + formatSignedLTR(w, 2) + '</span><span class="den">x</span></span><span class="eq-paren">)</span>');
      }

      case 'custom': {
        const raw = String(p.expr || 'x^2').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return wrap('<span class="eq-p1">' + raw + '</span>');
      }

      default:
        return wrap('x');
    }
  }

  /**
   * Standard form helper for quadratic: ax^2 + bx + c
   */
  function formatQuadraticStandardHTML(params) {
    const a = Number((params.a ?? 0.5).toFixed(2));
    const h = Number((params.p ?? 0).toFixed(2));
    const k = Number((params.k ?? 0).toFixed(2));
    const b = -2 * a * h;
    const c = a * h * h + k;
    const parts = [];
    if (Math.abs(a) >= 1e-9) {
      parts.push((Math.abs(a - 1) < 1e-9 ? '' : Math.abs(a + 1) < 1e-9 ? '−' : formatSignedLTR(a, 2)) + 'x<sup>2</sup>');
    }
    if (Math.abs(b) >= 1e-9) {
      const bStr = Math.abs(Math.abs(b) - 1) < 1e-9 ? '' : formatNumberLTR(Math.abs(b), 2);
      parts.push((b < 0 ? (parts.length ? ' − ' : '−') : (parts.length ? ' + ' : '')) + bStr + 'x');
    }
    if (Math.abs(c) >= 1e-9 || parts.length === 0) {
      parts.push(fmtCoeff(c, parts.length === 0));
    }
    return 'f(x) = ' + parts.join('');
  }

  /**
   * Compute slope m and y-intercept b from two distinct Cartesian points.
   * Returns null for invalid/non-finite inputs, overflow, or vertical lines (|x2 - x1| < 1e-9).
   */
  function computeLinearFromPoints(p1, p2) {
    if (!p1 || !p2 || !Number.isFinite(p1.x) || !Number.isFinite(p2.x) || !Number.isFinite(p1.y) || !Number.isFinite(p2.y)) {
      return null;
    }
    const dx = p2.x - p1.x;
    if (Math.abs(dx) < 1e-9) return null;
    const rawM = (p2.y - p1.y) / dx;
    if (!Number.isFinite(rawM)) return null;
    const rawB = p1.y - rawM * p1.x;
    if (!Number.isFinite(rawB)) return null;
    return {
      m: Math.abs(rawM) < 1e-12 ? 0 : rawM,
      b: Math.abs(rawB) < 1e-12 ? 0 : rawB
    };
  }

  /**
   * Evaluate a learner's linear equation attempt (y = m*x + b) with diagnostic Hebrew feedback.
   * Supports given.mode === 'two_points' ({ mode, p1, p2 }) and 'point_slope' ({ mode, p1, m }).
   */
  function evaluateLinearBuilderAttempt(given, userM, userB) {
    const TOL = 1e-6;
    if (!given || !given.p1 || !Number.isFinite(given.p1.x) || !Number.isFinite(given.p1.y)) {
      return {
        ok: false,
        mOk: false,
        bOk: false,
        expectedM: NaN,
        expectedB: NaN,
        feedbackM: 'נתוני המשימה אינם תקינים לחישוב השיפוע.',
        feedbackB: 'נתוני המשימה אינם תקינים לחישוב נקודת החיתוך.',
        passesOrigin: false
      };
    }

    let expectedM = NaN;
    let expectedB = NaN;

    if (given.mode === 'two_points') {
      if (!given.p2 || !Number.isFinite(given.p2.x) || !Number.isFinite(given.p2.y)) {
        return {
          ok: false,
          mOk: false,
          bOk: false,
          expectedM: NaN,
          expectedB: NaN,
          feedbackM: 'הנקודה השנייה חסרה או אינה תקינה.',
          feedbackB: 'לא ניתן לחשב את <bdi dir="ltr">b</bdi> ללא שתי נקודות תקינות.',
          passesOrigin: false
        };
      }
      const dxPts = given.p2.x - given.p1.x;
      const dyPts = given.p2.y - given.p1.y;
      if (Math.abs(dxPts) < 1e-9 && Math.abs(dyPts) < 1e-9) {
        return {
          ok: false,
          mOk: false,
          bOk: false,
          expectedM: NaN,
          expectedB: NaN,
          feedbackM: 'שתי הנקודות זהות — נקודה אחת אינה קובעת ישר יחיד.',
          feedbackB: 'בחרו שתי נקודות שונות כדי למצוא ייצוג אלגברי יחיד.',
          passesOrigin: false
        };
      }
      if (Math.abs(dxPts) < 1e-9) {
        return {
          ok: false,
          mOk: false,
          bOk: false,
          expectedM: NaN,
          expectedB: NaN,
          feedbackM: 'שתי הנקודות יוצרות קו אנכי (<bdi dir="ltr">x₁ = x₂</bdi>) — אין שיפוע מוגדר וזו אינה פונקציה.',
          feedbackB: 'קו אנכי אינו ניתן לייצוג כ־<bdi dir="ltr">y = mx + b</bdi>.',
          passesOrigin: false
        };
      }
      const res = computeLinearFromPoints(given.p1, given.p2);
      if (!res) {
        return {
          ok: false,
          mOk: false,
          bOk: false,
          expectedM: NaN,
          expectedB: NaN,
          feedbackM: 'לא ניתן לחשב שיפוע סופי עבור הנקודות שניתנו.',
          feedbackB: 'לא ניתן לחשב נקודת חיתוך סופית עבור הנקודות שניתנו.',
          passesOrigin: false
        };
      }
      expectedM = res.m;
      expectedB = res.b;
    } else if (given.mode === 'point_slope') {
      if (!Number.isFinite(given.m)) {
        return {
          ok: false,
          mOk: false,
          bOk: false,
          expectedM: NaN,
          expectedB: NaN,
          feedbackM: 'השיפוע הנתון אינו תקין.',
          feedbackB: 'לא ניתן לחשב את <bdi dir="ltr">b</bdi> ללא שיפוע תקין.',
          passesOrigin: false
        };
      }
      expectedM = Math.abs(given.m) < 1e-12 ? 0 : given.m;
      const rawB = given.p1.y - expectedM * given.p1.x;
      if (!Number.isFinite(rawB)) {
        return {
          ok: false,
          mOk: false,
          bOk: false,
          expectedM: NaN,
          expectedB: NaN,
          feedbackM: 'השיפוע הנתון גורם לחריגה מספרית.',
          feedbackB: 'לא ניתן לחשב ערך סופי עבור <bdi dir="ltr">b</bdi>.',
          passesOrigin: false
        };
      }
      expectedB = Math.abs(rawB) < 1e-12 ? 0 : rawB;
    } else {
      return {
        ok: false,
        mOk: false,
        bOk: false,
        expectedM: NaN,
        expectedB: NaN,
        feedbackM: 'סוג משימה לא נתמך.',
        feedbackB: 'סוג משימה לא נתמך.',
        passesOrigin: false
      };
    }

    const passesOrigin = Math.abs(expectedB) < TOL;
    const mFinite = Number.isFinite(userM);
    const bFinite = Number.isFinite(userB);
    const mOk = mFinite && Math.abs(userM - expectedM) < TOL;
    const bOk = bFinite && Math.abs(userB - expectedB) < TOL;

    let feedbackM = '';
    if (!mFinite) {
      feedbackM = 'הזינו מספר תקין עבור השיפוע <bdi dir="ltr">m</bdi>.';
    } else if (mOk) {
      feedbackM = given.mode === 'point_slope'
        ? 'השיפוע הנתון מדויק: <bdi dir="ltr">m = ' + formatSignedLTR(expectedM, 2) + '</bdi>.'
        : 'מדויק! השיפוע הוא <bdi dir="ltr">m = ' + formatSignedLTR(expectedM, 2) + '</bdi>.';
    } else if (given.mode === 'two_points') {
      const dx = given.p2.x - given.p1.x;
      const dy = given.p2.y - given.p1.y;
      if (Math.abs(dy) >= 1e-9 && Math.abs(userM - (dx / dy)) < TOL && Math.abs(expectedM - (dx / dy)) >= TOL) {
        feedbackM = 'נראה שהפכתם את השבר (<bdi dir="ltr">Δx / Δy</bdi>). השיפוע הוא <bdi dir="ltr">m = (y₂ − y₁) / (x₂ − x₁) = ' + formatSignedLTR(dy, 2) + ' / ' + formatSignedLTR(dx, 2) + ' = ' + formatSignedLTR(expectedM, 2) + '</bdi>.';
      } else if (Math.abs(expectedM) >= 1e-9 && Math.abs(userM + expectedM) < TOL) {
        feedbackM = 'טעות סימן בשיפוע! בדקו אם הישר עולה או יורד ואת סדר החיסור בנוסחה <bdi dir="ltr">m = (y₂ − y₁) / (x₂ − x₁)</bdi>.';
      } else {
        feedbackM = 'השיפוע אינו מדויק. היעזרו בנוסחה <bdi dir="ltr">m = (y₂ − y₁) / (x₂ − x₁)</bdi> (<bdi dir="ltr">Δy</bdi> במונה, <bdi dir="ltr">Δx</bdi> במכנה).';
      }
    } else {
      if (Math.abs(expectedM) >= 1e-9 && Math.abs(userM + expectedM) < TOL) {
        feedbackM = 'טעות סימן בשיפוע הנתון: נדרש <bdi dir="ltr">m = ' + formatSignedLTR(expectedM, 2) + '</bdi>.';
      } else {
        feedbackM = 'השתמשו בשיפוע הנתון במשימה: <bdi dir="ltr">m = ' + formatSignedLTR(expectedM, 2) + '</bdi>.';
      }
    }

    let feedbackB = '';
    if (!bFinite) {
      feedbackB = 'הזינו מספר תקין עבור <bdi dir="ltr">b</bdi>.';
    } else if (bOk) {
      feedbackB = 'מדויק! נקודת החיתוך עם ציר <bdi dir="ltr">y</bdi> היא <bdi dir="ltr">(0, ' + formatSignedLTR(expectedB, 2) + ')</bdi>' +
        (passesOrigin ? ' — הישר עובר בראשית הצירים.' : ' — ומאחר ש־<bdi dir="ltr">b ≠ 0</bdi> הישר אינו עובר בראשית.');
    } else {
      const forgotP1 = Math.abs(expectedM * given.p1.x) >= 1e-9 &&
        Math.abs(userB - (given.p1.y + expectedM * given.p1.x)) < TOL;
      const forgotP2 = given.mode === 'two_points' &&
        Math.abs(expectedM * given.p2.x) >= 1e-9 &&
        Math.abs(userB - (given.p2.y + expectedM * given.p2.x)) < TOL;
      if (forgotP1 || forgotP2) {
        const refPt = forgotP1 ? given.p1 : given.p2;
        feedbackB = 'שכחתם להפוך סימן בהעברת <bdi dir="ltr">m · x₁</bdi> אגף! השתמשו בנוסחה <bdi dir="ltr">b = y₁ − m · x₁</bdi> עם הנקודה <bdi dir="ltr">(' + formatSignedLTR(refPt.x, 2) + ', ' + formatSignedLTR(refPt.y, 2) + ')</bdi>.';
      } else if (Math.abs(expectedB) >= 1e-9 && Math.abs(userB + expectedB) < TOL) {
        feedbackB = 'טעות סימן ב־<bdi dir="ltr">b</bdi>! בדקו את החישוב <bdi dir="ltr">b = y₁ − m · x₁</bdi> (זכרו שנקודת החיתוך עם ציר <bdi dir="ltr">y</bdi> היא <bdi dir="ltr">(0, b)</bdi>).';
      } else {
        feedbackB = 'ערך <bdi dir="ltr">b</bdi> אינו מדויק. הציבו את <bdi dir="ltr">(' + formatSignedLTR(given.p1.x, 2) + ', ' + formatSignedLTR(given.p1.y, 2) + ')</bdi> ואת <bdi dir="ltr">m = ' + formatSignedLTR(expectedM, 2) + '</bdi> בנוסחה <bdi dir="ltr">b = y₁ − m · x₁</bdi>.';
      }
    }

    return {
      ok: mOk && bOk,
      mOk: mOk,
      bOk: bOk,
      expectedM: expectedM,
      expectedB: expectedB,
      feedbackM: feedbackM,
      feedbackB: feedbackB,
      passesOrigin: passesOrigin
    };
  }

  /**
   * Symmetric point pairs around the vertex (p, k) of f(x) = a(x - p)^2 + k.
   * Returns null for non-quadratic (a === 0) or non-finite parameters.
   */
  function getQuadraticSymmetricPairs(a, p, k, distances) {
    if (!Number.isFinite(a) || Math.abs(a) < 1e-12 || !Number.isFinite(p) || !Number.isFinite(k)) {
      return null;
    }
    const rawDists = Array.isArray(distances) ? distances : [1, 2, 3];
    const dists = rawDists.filter(function (d) {
      return typeof d === 'number' && Number.isFinite(d) && d > 0;
    });
    const vX = Math.abs(p) < 1e-12 ? 0 : p;
    const vY = Math.abs(k) < 1e-12 ? 0 : k;
    return {
      vertex: { x: vX, y: vY },
      pairs: dists.map(function (d) {
        const y = a * d * d + k;
        const xLeft = vX - d;
        const xRight = vX + d;
        return {
          d: d,
          xLeft: Math.abs(xLeft) < 1e-12 ? 0 : xLeft,
          xRight: Math.abs(xRight) < 1e-12 ? 0 : xRight,
          y: Math.abs(y) < 1e-12 ? 0 : y
        };
      })
    };
  }

  // Export
  NS.C4_HZ = C4_HZ;
  NS.MAJOR_OFFSETS = MAJOR_OFFSETS;
  NS.PENTA_OFFSETS = PENTA_OFFSETS;
  NS.clamp = clamp;
  NS.isFiniteReal = isFiniteReal;
  NS.isInAudibleViewport = isInAudibleViewport;
  NS.viewportGainFactor = viewportGainFactor;
  NS.yToFrequency = yToFrequency;
  NS.yToNoteInfo = yToNoteInfo;
  NS.frequencyToY = frequencyToY;
  NS.frequencyToNoteName = frequencyToNoteName;
  NS.formatNumberLTR = formatNumberLTR;
  NS.formatSignedLTR = formatSignedLTR;
  NS.parseCustomExpression = parseCustomExpression;
  NS.evaluatePreset = evaluatePreset;
  NS.makePresetFn = makePresetFn;
  NS.numericalDerivative = numericalDerivative;
  NS.analyzeDerivative = analyzeDerivative;
  NS.findHorizontalHits = findHorizontalHits;
  NS.isDiscontinuous = isDiscontinuous;
  NS.findKeyPoints = findKeyPoints;
  NS.findIntersections = findIntersections;
  NS.computeRMS = computeRMS;
  NS.rmsToAccuracyPct = rmsToAccuracyPct;
  NS.formatPresetEquationHTML = formatPresetEquationHTML;
  NS.formatQuadraticStandardHTML = formatQuadraticStandardHTML;
  NS.computeLinearFromPoints = computeLinearFromPoints;
  NS.evaluateLinearBuilderAttempt = evaluateLinearBuilderAttempt;
  NS.getQuadraticSymmetricPairs = getQuadraticSymmetricPairs;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = NS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
