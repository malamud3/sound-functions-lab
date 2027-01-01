#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');

function walkFiles(dir, ext) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, ext));
    else if (entry.name.endsWith(ext)) out.push(full);
  }
  return out.sort();
}

function testAssetGraph() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const cssRefs = [...html.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"\s*\/?>/g)].map(m => m[1]);
  const jsRefs = [...html.matchAll(/<script\s+defer\s+src="([^"]+)"><\/script>/g)].map(m => m[1]);

  assert.ok(cssRefs.length > 0, 'No CSS files referenced in index.html');
  assert.ok(jsRefs.length > 0, 'No JS files referenced in index.html');

  const diskCss = walkFiles(path.join(ROOT, 'css'), '.css').map(p => path.relative(ROOT, p).replace(/\\/g, '/'));
  const diskJs = walkFiles(path.join(ROOT, 'js'), '.js').map(p => path.relative(ROOT, p).replace(/\\/g, '/'));

  for (const ref of [...cssRefs, ...jsRefs]) {
    assert.ok(fs.existsSync(path.join(ROOT, ref)), `Missing referenced asset: ${ref}`);
  }
  const orphanCss = diskCss.filter(f => !cssRefs.includes(f));
  const orphanJs = diskJs.filter(f => !jsRefs.includes(f));
  assert.deepStrictEqual(orphanCss, [], `Orphan CSS files found: ${orphanCss.join(', ')}`);
  assert.deepStrictEqual(orphanJs, [], `Orphan JS files found: ${orphanJs.join(', ')}`);

  console.log(`PASS asset graph (${cssRefs.length} CSS, ${jsRefs.length} JS, 0 orphans)`);
  return jsRefs;
}

function testSyntax(jsRefs) {
  for (const rel of jsRefs) {
    execFileSync(process.execPath, ['--check', path.join(ROOT, rel)]);
  }
  console.log(`PASS syntax check (${jsRefs.length} JS files)`);
}

function testMathEngine() {
  const math = require(path.join(ROOT, 'js/core/math-engine.js'));

  assert.strictEqual(math.formatSignedLTR(-2.5, 2), '−2.5');
  assert.strictEqual(math.formatSignedLTR(0, 2), '0');
  assert.strictEqual(math.formatSignedLTR(NaN, 2), '—');

  assert.deepStrictEqual([0, 1, 2, 3, 4, 7].map(y => math.yToNoteInfo(y, 'major').latin), ['C4', 'D4', 'E4', 'F4', 'G4', 'C5']);
  assert.deepStrictEqual([0, 1, 2, 3, 4, 5].map(y => math.yToNoteInfo(y, 'pentatonic').latin), ['C4', 'D4', 'E4', 'G4', 'A4', 'C5']);

  assert.deepStrictEqual([-12, -1, 0, 1, 2, 9, 12].map(y => math.yToNoteInfo(y).latin),
    ['C3', 'B3', 'C4', 'C#4', 'D4', 'A4', 'C5']);
  assert.strictEqual(math.yToFrequency(0), 261.6256);
  for (let y = -6; y <= 6; y += 0.25) {
    const hz = math.yToFrequency(y);
    assert.ok(Math.abs(12 * Math.log2(hz / 261.6256) - y) < 1e-10);
    assert.ok(Math.abs(math.frequencyToY(hz) - y) < 1e-10);
  }

  assert.strictEqual(math.viewportGainFactor(0), 1);
  assert.strictEqual(math.viewportGainFactor(5.8), 1);
  assert.ok(math.viewportGainFactor(6.05) > 0 && math.viewportGainFactor(6.05) < 1);
  assert.strictEqual(math.viewportGainFactor(7), 0);

  assert.strictEqual(math.analyzeDerivative(x => Math.abs(x), 0).kind, 'corner');
  assert.strictEqual(math.analyzeDerivative(x => Math.abs(x), 0.08).kind, 'corner');
  assert.strictEqual(math.analyzeDerivative(x => Math.abs(x), 0.5).kind, 'smooth');
  assert.strictEqual(math.analyzeDerivative(x => 5 * x * x, 0.05).kind, 'smooth');
  const quad = math.analyzeDerivative(x => 0.4 * x * x - 1, 0);
  assert.strictEqual(quad.kind, 'smooth');
  assert.ok(Math.abs(quad.slope) < 0.01);
  assert.strictEqual(math.analyzeDerivative(x => Math.floor(x), 0).kind, 'jump');

  assert.strictEqual(math.findKeyPoints(x => Math.abs(x), -6, 6).roots.length, 1);
  assert.strictEqual(math.findKeyPoints(x => x * x, -6, 6).roots.length, 1);
  assert.strictEqual(math.findKeyPoints(x => 0.5 * Math.pow(x - 0.33, 2), -6, 6).roots.length, 1);
  assert.strictEqual(math.findKeyPoints(x => Math.floor(x), -6, 6).roots.length, 0);

  const hits = math.findHorizontalHits(x => x * x - 2, 2, -6, 6);
  assert.strictEqual(hits.length, 2);

  const parsed = math.parseCustomExpression('x*sin(6/x)');
  assert.ok(parsed.ok && Number.isFinite(parsed.fn(1)));

  const cos2x = math.parseCustomExpression('cos 2x');
  assert.ok(cos2x.ok && Math.abs(cos2x.fn(2) - Math.cos(4)) < 1e-9);
  const sinxMul2 = math.parseCustomExpression('sin x * 2');
  assert.ok(sinxMul2.ok && Math.abs(sinxMul2.fn(1) - Math.sin(1) * 2) < 1e-9);
  const sinNegX = math.parseCustomExpression('sin -x');
  assert.ok(sinNegX.ok && Math.abs(sinNegX.fn(1) - Math.sin(-1)) < 1e-9);

  const linNeg = math.formatPresetEquationHTML('linear', { m: -1.5, b: -2 });
  assert.ok(linNeg.includes('−1.5') && !linNeg.includes('-1.5'), `Unexpected minus in ${linNeg}`);
  const cubicZero = math.formatPresetEquationHTML('cubic', { a: 0, k: 2 });
  assert.ok(!cubicZero.includes('0x'), `Unexpected 0x in ${cubicZero}`);
  const lnNeg1 = math.formatPresetEquationHTML('ln', { a: -1, k: 0 });
  assert.ok(lnNeg1.includes('−ln(x)'), `Unexpected ln formatting: ${lnNeg1}`);

  console.log('PASS math engine tests');
}

function testCurriculumAndChallenges() {
  const math = require(path.join(ROOT, 'js/core/math-engine.js'));
  const data = require(path.join(ROOT, 'js/data/curriculum-data.js'));
  const challenges = require(path.join(ROOT, 'js/data/challenges.js'));
  const course = require(path.join(ROOT, 'js/data/course-curriculum.js'));

  assert.ok(data.PRESETS.length >= 13);
  assert.ok(data.DUET_SCENARIOS.length >= 6);

  for (const lvl of [1, 2, 3]) {
    const qCur = challenges.getDetectiveQuestion(lvl, 0);
    const qProc = challenges.getDetectiveQuestion(lvl, 25);
    assert.ok(qCur.correctIndex >= 0 && qCur.correctIndex < qCur.options.length);
    assert.ok(qProc.correctIndex >= 0 && qProc.correctIndex < qProc.options.length);
  }

  assert.strictEqual(course.COURSE_UNITS.length, 4);
  assert.strictEqual(course.COURSE_LESSONS.length, 8);
  let totalSteps = 0;
  for (const lesson of course.COURSE_LESSONS) {
    assert.ok(lesson.steps.length >= 3, `Lesson ${lesson.id} has fewer than 3 steps`);
    for (const step of lesson.steps) {
      totalSteps++;
      if (step.presetId) assert.ok(typeof math.makePresetFn(step.presetId, step.params)(1) === 'number');
      if (step.fnA) assert.ok(typeof math.makePresetFn(step.fnA.presetId, step.fnA.params)(1) === 'number');
      if (step.fnB) assert.ok(typeof math.makePresetFn(step.fnB.presetId, step.fnB.params)(1) === 'number');
    }
  }
  assert.strictEqual(totalSteps, course.getTotalSteps());

  console.log(`PASS curriculum & challenges (4 units, 8 lessons, ${totalSteps} steps)`);
}

function testPedagogicalLiteratureFeatures() {
  const math = require(path.join(ROOT, 'js/core/math-engine.js'));
  const challenges = require(path.join(ROOT, 'js/data/challenges.js'));
  const course = require(path.join(ROOT, 'js/data/course-curriculum.js'));
  const storage = require(path.join(ROOT, 'js/ui/storage.js'));

  const validConcepts = new Set(course.CONCEPT_META.map(c => c.id));
  assert.strictEqual(validConcepts.size, 8, 'Expected 8 core concepts in CONCEPT_META');

  // 1. shuffleQuestion preserves option -> optionFeedback alignment
  const sampleQ = {
    options: ['A', 'B', 'C', 'D'],
    correctIndex: 1,
    optionFeedback: ['fbA', null, 'fbC', 'fbD']
  };
  for (let i = 0; i < 25; i++) {
    const sh = challenges.shuffleQuestion(sampleQ);
    assert.strictEqual(sh.options[sh.correctIndex], 'B');
    assert.strictEqual(sh.optionFeedback[sh.correctIndex], null);
    for (let k = 0; k < sh.options.length; k++) {
      const origIdx = sampleQ.options.indexOf(sh.options[k]);
      assert.strictEqual(sh.optionFeedback[k], sampleQ.optionFeedback[origIdx]);
    }
  }

  // 2. Lesson objectives, key points, POE predictions, distractor feedback, self-explanation
  let predictCount = 0;
  let assessedCount = 0;
  for (const lesson of course.COURSE_LESSONS) {
    assert.ok(Array.isArray(lesson.objectives) && lesson.objectives.length >= 2, `Lesson ${lesson.id} missing objectives`);
    {
      assert.ok(lesson.exit);
      assert.ok(Array.isArray(lesson.keyPoints) && lesson.keyPoints.length >= 3, `Lesson ${lesson.id} missing keyPoints`);
    }
    for (const step of lesson.steps) {
      if (step.predict) {
        predictCount++;
        assert.ok(step.predict.question && step.predict.reveal);
        assert.ok(Array.isArray(step.predict.options) && step.predict.options.length >= 3);
        assert.ok(step.predict.correctIndex >= 0 && step.predict.correctIndex < step.predict.options.length);
      }
      if (step.type === 'quiz' || step.type === 'sketch_quiz') {
        assessedCount++;
        assert.ok(validConcepts.has(step.concept), `Invalid concept on lesson ${lesson.id} quiz`);
        assert.ok(Array.isArray(step.optionFeedback) && step.optionFeedback.length === step.options.length);
        assert.strictEqual(step.optionFeedback[step.correctIndex], null);
        assert.ok(step.selfExplain && step.selfExplain.options.length === 3);
      }
      if (step.type === 'pairs') {
        assessedCount++;
        assert.ok(validConcepts.has(step.concept), `Invalid concept on lesson ${lesson.id} pairs`);
        assert.ok(typeof step.wrongFeedback === 'string' && step.wrongFeedback.length > 0);
        assert.ok(step.selfExplain && step.selfExplain.options.length === 3);
      }
    }
  }
  assert.ok(predictCount >= 6, `Expected >= 6 POE prediction steps, got ${predictCount}`);
  assert.ok(assessedCount >= 8, `Expected >= 8 assessed steps, got ${assessedCount}`);

  // 3. Spaced & interleaved retrieval warm-ups for Lessons 3–8
  assert.deepStrictEqual(course.getWarmupForLesson(1), []);
  assert.deepStrictEqual(course.getWarmupForLesson(2), []);
  for (let lessonId = 3; lessonId <= 8; lessonId++) {
    const items = course.getWarmupForLesson(lessonId);
    assert.strictEqual(items.length, 2, `Lesson ${lessonId} should have 2 warm-up items`);
    assert.notStrictEqual(items[0].concept, items[1].concept, `Lesson ${lessonId} warm-up concepts should be interleaved`);
    for (const item of items) {
      assert.ok(item.sourceLesson < lessonId, `Warm-up sourceLesson must precede lesson ${lessonId}`);
      assert.ok(validConcepts.has(item.concept), `Invalid warm-up concept: ${item.concept}`);
      assert.ok(Array.isArray(item.optionFeedback) && item.optionFeedback.length === item.options.length);
      assert.strictEqual(item.optionFeedback[item.correctIndex], null);
      if (item.duetQuiz) {
        assert.ok(Number.isFinite(math.makePresetFn(item.fnA.presetId, item.fnA.params)(1)));
        assert.ok(Number.isFinite(math.makePresetFn(item.fnB.presetId, item.fnB.params)(1)));
      } else {
        assert.ok(Number.isFinite(math.makePresetFn(item.presetId, item.params)(1)));
      }
    }
  }

  // 4. Check numeric counterexamples and avoid inferring mastery from counts.
  const rec = math.makePresetFn('reciprocal', { a: 2 });
  assert.ok(!Number.isFinite(rec(0)));
  assert.strictEqual(rec(0.1), 20);
  assert.strictEqual(math.viewportGainFactor(rec(0.1)), 0);
  assert.ok(Number.isFinite(rec(1e-5)));
  assert.ok(Number.isFinite(math.makePresetFn('ln', { a: 1 })(1e-7)));
  const parabola = math.makePresetFn('quadratic', { a: 0.4, p: 0, k: -1 });
  const differences = [-2, -1, 0, 1].map(x => Number((parabola(x+1)-parabola(x)).toFixed(2)));
  assert.deepStrictEqual(differences, [-1.2, -0.4, 0.4, 1.2]);
  assert.deepStrictEqual(differences.map(Math.abs), [1.2, 0.4, 0.4, 1.2]);
  const mapping = course.getLessonById(3).steps[0].config.scaleMode;
  const interval = y => 12*Math.log2(math.yToFrequency(y+1,mapping)/math.yToFrequency(y,mapping));
  assert.ok([-2, 0, 1, 2, 3].every(y => Math.abs(interval(y)-1) < 0.00001));
  assert.deepStrictEqual(storage.Storage.createDefaultAnalytics().confidence, []);
  assert.strictEqual(storage.Storage.computeCalibration, undefined);

  console.log(`PASS course structure and mathematical checks (${predictCount} POE, ${assessedCount} assessed, 6 warm-up sets)`);
}

function testMilestoneFeatures() {
  const vm = require('vm');
  const math = require(path.join(ROOT, 'js/core/math-engine.js'));
  const course = require(path.join(ROOT, 'js/data/course-curriculum.js'));
  const storage = require(path.join(ROOT, 'js/ui/storage.js'));

  // 1. Storage key isolated from the old trial
  assert.strictEqual(storage.Storage.STORAGE_KEY, 'soundFunctionsCourse_grades89_v4');

  // 2. computeLinearFromPoints
  assert.deepStrictEqual(math.computeLinearFromPoints({ x: -2, y: -1 }, { x: 2, y: 3 }), { m: 1, b: 1 });
  assert.deepStrictEqual(math.computeLinearFromPoints({ x: -1, y: 4 }, { x: 1, y: 0 }), { m: -2, b: 2 });
  const horiz = math.computeLinearFromPoints({ x: -3, y: 5 }, { x: 4, y: 5 });
  assert.deepStrictEqual(horiz, { m: 0, b: 5 });
  assert.strictEqual(Object.is(horiz.m, -0), false);
  const negZeroB = math.computeLinearFromPoints({ x: -1, y: -2 }, { x: 1, y: 2 });
  assert.deepStrictEqual(negZeroB, { m: 2, b: 0 });
  assert.strictEqual(Object.is(negZeroB.b, -0), false);
  assert.strictEqual(math.computeLinearFromPoints({ x: 5, y: 1 }, { x: 5, y: 4 }), null);
  assert.strictEqual(math.computeLinearFromPoints({ x: 0, y: 0 }, { x: 1e-100, y: 1e308 }), null);
  assert.strictEqual(math.computeLinearFromPoints({ x: 1, y: NaN }, { x: 2, y: 3 }), null);

  // 3. evaluateLinearBuilderAttempt
  const okRes = math.evaluateLinearBuilderAttempt({ mode: 'two_points', p1: { x: -2, y: -1 }, p2: { x: 2, y: 3 } }, 1, 1);
  assert.strictEqual(okRes.ok, true);
  assert.strictEqual(okRes.passesOrigin, false);
  assert.ok(okRes.feedbackB.includes('(0, 1)'));

  const originRes = math.evaluateLinearBuilderAttempt({ mode: 'two_points', p1: { x: -1, y: -2 }, p2: { x: 2, y: 4 } }, 2, 0);
  assert.strictEqual(originRes.ok, true);
  assert.strictEqual(originRes.passesOrigin, true);

  const invRes = math.evaluateLinearBuilderAttempt({ mode: 'two_points', p1: { x: 0, y: 0 }, p2: { x: 1, y: 2 } }, 0.5, 0);
  assert.strictEqual(invRes.mOk, false);
  assert.ok(invRes.feedbackM.includes('Δx / Δy'));

  const signMRes = math.evaluateLinearBuilderAttempt({ mode: 'two_points', p1: { x: -1, y: 4 }, p2: { x: 1, y: 0 } }, 2, 2);
  assert.strictEqual(signMRes.mOk, false);
  assert.strictEqual(signMRes.bOk, true);
  assert.ok(signMRes.feedbackM.includes('סימן'));

  // Forgot sign flip on p1 (point_slope) and on p2 (two_points when p1.x === 0)
  const flipP1 = math.evaluateLinearBuilderAttempt({ mode: 'point_slope', p1: { x: 2, y: 1 }, m: -1 }, -1, -1);
  assert.strictEqual(flipP1.mOk, true);
  assert.strictEqual(flipP1.bOk, false);
  assert.ok(flipP1.feedbackB.includes('להפוך סימן'));

  const flipP2 = math.evaluateLinearBuilderAttempt({ mode: 'two_points', p1: { x: 0, y: 1 }, p2: { x: 2, y: 5 } }, 2, 9);
  assert.strictEqual(flipP2.mOk, true);
  assert.strictEqual(flipP2.bOk, false);
  assert.ok(flipP2.feedbackB.includes('להפוך סימן'));

  const samePt = math.evaluateLinearBuilderAttempt({ mode: 'two_points', p1: { x: 2, y: 3 }, p2: { x: 2, y: 3 } }, 1, 1);
  assert.strictEqual(samePt.ok, false);
  assert.ok(samePt.feedbackM.includes('זהות'));
  assert.ok(!samePt.feedbackM.includes('אנכי'));

  const badP2 = math.evaluateLinearBuilderAttempt({ mode: 'two_points', p1: { x: 1, y: 2 }, p2: { x: 3, y: NaN } }, 1, 1);
  assert.strictEqual(badP2.ok, false);
  assert.ok(!badP2.feedbackM.includes('אנכי'));

  const vertRes = math.evaluateLinearBuilderAttempt({ mode: 'two_points', p1: { x: 5, y: 1 }, p2: { x: 5, y: 4 } }, 0, 5);
  assert.strictEqual(vertRes.ok, false);
  assert.ok(vertRes.feedbackM.includes('אנכי'));

  const psOk = math.evaluateLinearBuilderAttempt({ mode: 'point_slope', p1: { x: 2, y: 1 }, m: -1 }, -1, 3);
  assert.strictEqual(psOk.ok, true);
  assert.strictEqual(psOk.expectedM, -1);
  assert.strictEqual(psOk.expectedB, 3);

  const nanRes = math.evaluateLinearBuilderAttempt({ mode: 'two_points', p1: { x: -2, y: -1 }, p2: { x: 2, y: 3 } }, NaN, undefined);
  assert.strictEqual(nanRes.ok, false);
  assert.strictEqual(nanRes.mOk, false);
  assert.strictEqual(nanRes.bOk, false);

  // 4. getQuadraticSymmetricPairs
  const sym = math.getQuadraticSymmetricPairs(0.5, -3, 1);
  assert.deepStrictEqual(sym.vertex, { x: -3, y: 1 });
  assert.deepStrictEqual(sym.pairs, [
    { d: 1, xLeft: -4, xRight: -2, y: 1.5 },
    { d: 2, xLeft: -5, xRight: -1, y: 3 },
    { d: 3, xLeft: -6, xRight: 0, y: 5.5 }
  ]);
  const symHalf = math.getQuadraticSymmetricPairs(1, 0.5, -0, [-1, 0, NaN, Infinity, 1, 2]);
  assert.deepStrictEqual(symHalf.vertex, { x: 0.5, y: 0 });
  assert.strictEqual(Object.is(symHalf.vertex.y, -0), false);
  assert.deepStrictEqual(symHalf.pairs, [
    { d: 1, xLeft: -0.5, xRight: 1.5, y: 1 },
    { d: 2, xLeft: -1.5, xRight: 2.5, y: 4 }
  ]);
  assert.strictEqual(math.getQuadraticSymmetricPairs(0, 1, 2), null);
  assert.strictEqual(math.getQuadraticSymmetricPairs(NaN, 1, 2), null);

  // 5. Curriculum track metadata & new Board 1–4 steps
  for (let id = 1; id <= 4; id++) {
    assert.strictEqual(course.getLessonById(id).track, 'grade8', `Lesson ${id} should be grade 8`);
  }
  for (let id = 5; id <= 8; id++) {
    assert.strictEqual(course.getLessonById(id).track, 'grade9', `Lesson ${id} should be grade 9`);
  }
  assert.ok(course.getLessonById(2).objectives[1].includes('m ≠ 0'));
  assert.ok(course.getLessonById(2).keyPoints[1].includes('m ≠ 0'));

  const l2Gallery = course.getLessonById(2).steps[2];
  assert.strictEqual(l2Gallery.type, 'explore_gallery');
  assert.strictEqual(l2Gallery.items.length, 4);
  assert.ok(l2Gallery.items.some(it => it.verticalLineX === 5));

  const l3Build = course.getLessonById(3).steps[2];
  assert.strictEqual(l3Build.type, 'build_linear');
  assert.strictEqual(l3Build.challenges.length, 3);
  const expected = [
    { m: 1, b: 1 },
    { m: -2, b: 2 },
    { m: -1, b: 3 }
  ];
  l3Build.challenges.forEach((ch, idx) => {
    const check = math.evaluateLinearBuilderAttempt(ch, expected[idx].m, expected[idx].b);
    assert.strictEqual(check.ok, true, `Challenge ${ch.id} expected solution failed`);
  });

  const l5 = course.getLessonById(5);
  assert.strictEqual(l5.steps[0].showSymmetryPairs, true);
  require('../js/data/inquiries.js');
  const checks=[
    [[0,0,0],[-5,0]], [[2,1,0,-1],[3,6]], [[2,4,1,-2],[2,8]],
    [[2,1,0,-1],[3,4]], [[4,2,-2,0],[-1.5,-6]], [[0,1,-2],[4,-3]],
    [[2,1,0,2],[-5,1]], [[-4,0,2,0,-4],[-1,3]]
  ];
  for(const lesson of course.COURSE_LESSONS){
    const items=lesson.steps.filter(st=>st.type==='inquiry');
    assert.equal(items.length,1);
    const st=items[0];
    assert.equal(st.inquiryId,lesson.id);
    const spec=course.Inquiries.investigations[lesson.id];
    const [answers,applied]=checks[lesson.id-1];
    assert.equal(spec.rules.filter(r=>!r[1]).length,1);
    assert.ok(spec.guesses[spec.expected]);
    assert.deepEqual(spec.application.fields.map(field=>field[1]),applied);
    assert.equal(spec.values.length,answers.length);
    spec.values.forEach((value,i)=>{
      const [min,max,tick]=spec.range;
      assert.ok(value>=min && value<=max && Number.isInteger((value-min)/tick));
      const {row}=course.Inquiries.trial(st,value);
      assert.equal(row.length,spec.columns.length-1);
      assert.ok(row.every(Number.isFinite));
      assert.equal(row.at(-1),answers[i]);
      if(lesson.id===5)assert.equal(row[0],row.at(-1));
      assert.ok(spec.calculation(value,row).length);
    });
  }
  console.log('PASS 8 inquiries, trial values, unique conclusions, independent applications');

  const prediction = course.Inquiries.investigations[3].comparisons.find(c=>c.prediction).prediction;
  const base = prediction.original;
  assert.deepStrictEqual(base,{m:1,b:0});
  for(const key of ['b','m']){
    for(const n of prediction[key]){
      assert.notEqual(n,base[key]);
      const line = {...base,[key]:n};
      const [start,interval] = prediction.feedback(line,base);
      assert.equal(start.correct,line.b>0 ? 0 : line.b<0 ? 2 : 1);
      assert.equal(interval.correct,Math.abs(line.m)>1 ? 0 : line.m===0 ? 2 : 1);
      assert.ok(start.text.length && interval.text.length);
    }
  }
  console.log('PASS first pitch and interval predictions for each slope and intercept');
  assert.strictEqual(course.getLessonById(6).steps[0].type, 'duet_listen');
  assert.strictEqual(course.getLessonById(6).steps[0].fnA.params.a, 0.5);
  assert.strictEqual(course.getLessonById(6).steps[0].fnA.params.p, 0);
  assert.strictEqual(course.getLessonById(6).steps[0].fnB.params.a, 0.5);
  assert.strictEqual(course.getLessonById(6).steps[0].fnB.params.p, -3);
  assert.strictEqual(course.getLessonById(6).steps[0].predict.correctIndex, 0);

  assert.equal(course.getTotalSteps(),35);
  assert.deepStrictEqual(course.FINAL_EXAM.map(q=>q.sourceLesson),[1,2,3,4,5,6,7,8]);
  assert.equal(course.parseCourseNumber('−1/2'),-0.5);
  assert.equal(course.parseCourseNumber('2,75'),2.75);
  for(const bad of ['','1/0','1/2/3','-','3x','1 2']) assert.ok(Number.isNaN(course.parseCourseNumber(bad)));
  const allItems=[...course.FINAL_EXAM, ...Object.values(course.WARMUP_BANK).flat(), ...course.COURSE_LESSONS.flatMap(l=>l.steps)];
  for(const item of allItems){
    for(const plot of [item,item.fnA,item.fnB,...(item.items||[])]){
      if(plot && plot.presetId) assert.ok(['constant','linear_inc','linear_dec','quadratic'].includes(plot.presetId));
    }
    assert.ok(!JSON.stringify(item).includes('@'));
    if(item.options){
      assert.equal(new Set(item.options).size,item.options.length);
      assert.equal(item.optionFeedback.filter(Boolean).length,item.options.length-1);
      assert.equal(item.optionFeedback[item.correctIndex],null);
      assert.ok(item.explanation);
    }
  }
  const calculations=allItems.filter(item=>item.type==='calculate');
  assert.deepEqual(calculations.map(st=>st.fields.map(f=>f.answer)),[
    [1,2,6],[2,3,4],[0.5,1.5,2],[1,3,3],
    [1-Math.sqrt(3),1+Math.sqrt(3)].map(v=>Number(v.toFixed(2))),[2,4,1,3]
  ]);
  // 6. transfer.js: 10 topics / 20 items & grade-specific menu groups
  function makeMockEl(tag) {
    let _cls = '';
    const el = {
      tagName: tag.toUpperCase(),
      textContent: '',
      children: [],
      dataset: {},
      attributes: {},
      listeners: {},
      classList: {
        _s: new Set(),
        add(...cs) { cs.forEach(c => this._s.add(c)); _cls = [...this._s].join(' '); },
        remove(...cs) { cs.forEach(c => this._s.delete(c)); _cls = [...this._s].join(' '); },
        contains(c) { return this._s.has(c); }
      },
      addEventListener(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
      click() { (this.listeners.click || []).forEach(fn => fn()); },
      setAttribute(k, v) { this.attributes[k] = String(v); },
      append(...xs) { xs.forEach(x => this.children.push(x)); },
      replaceChildren(...xs) { this.children = xs; },
      showModal() {},
      close() {},
      focus() {}
    };
    Object.defineProperty(el, 'className', {
      get() { return _cls; },
      set(v) { _cls = String(v || ''); el.classList._s = new Set(_cls.split(/\s+/).filter(Boolean)); }
    });
    return el;
  }
  const byId = {};
  const sandbox = {
    window: {
      SoundMath: {
        Storage: storage.Storage,
        UI: { $: id => (byId[id] = byId[id] || makeMockEl('div')) },
        shuffleQuestion: q => q
      },
      addEventListener() {}
    },
    document: {
      createElement: makeMockEl,
      querySelectorAll: () => [],
      addEventListener() {},
      body: makeMockEl('body')
    },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    queueMicrotask,
    console
  };
  sandbox.globalThis = sandbox.window;
  const transferSrc = fs.readFileSync(path.join(ROOT, 'js/ui/transfer.js'), 'utf8');
  // Verify exact item count (10 topics * 2 items = 20 items) via VM loading
  vm.runInNewContext(transferSrc, sandbox);
  sandbox.window.SoundMath.Transfer.init(() => {}, () => 1);
  const dialogBody = sandbox.document.body.children[0].children[1];
  const host = makeMockEl('div');
  sandbox.window.SoundMath.Transfer.addSummary(host);
  host.children[0].children.find(c => c.tagName === 'BUTTON').click();
  const groupHeads = [];
  const topicBtns = [];
  (function walk(n) {
    if (n.className === 'transfer-group-head') groupHeads.push(n.textContent);
    if (n.className === 'choice-btn') topicBtns.push(n.textContent);
    (n.children || []).forEach(walk);
  })(dialogBody);
  assert.deepStrictEqual(groupHeads, ['כיתה ח׳ · ישרים', 'כיתה ט׳ · פרבולות']);
  assert.strictEqual(topicBtns.length, 10, `Expected 10 transfer topics, got ${topicBtns.length}`);
  const itemMatches = transferSrc.match(/\[\s*['"][^'"]+['"],\s*['"][^'"]+['"],\s*['"][^'"]+['"],\s*['"][^'"]+['"],\s*['"][^'"]+['"],\s*['"][^'"]+['"]\s*\]/g);
  assert.strictEqual(itemMatches && itemMatches.length, 20, 'Expected 20 transfer items (2 per topic)');

  console.log('PASS milestone features (linear builder, symmetry pairs, tracks, 4-lines gallery, 10 transfer topics / 20 items)');
}

function main() {
  const jsRefs = testAssetGraph();
  testSyntax(jsRefs);
  testMathEngine();
  testCurriculumAndChallenges();
  testPedagogicalLiteratureFeatures();
  testMilestoneFeatures();
  console.log('ALL TESTS PASSED');
}

main();
