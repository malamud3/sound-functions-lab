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
  assert.strictEqual(validConcepts.size, 7, 'Expected 7 core concepts in CONCEPT_META');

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
    if (lesson.id <= 7) {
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
  assert.ok([-2, 0, 1, 2, 3].every(y => Math.abs(interval(y)-2) < 0.00001));
  assert.deepStrictEqual(storage.Storage.createDefaultAnalytics().confidence, []);
  assert.strictEqual(storage.Storage.computeCalibration, undefined);

  console.log(`PASS course structure and mathematical checks (${predictCount} POE, ${assessedCount} assessed, 6 warm-up sets)`);
}

function main() {
  const jsRefs = testAssetGraph();
  testSyntax(jsRefs);
  testMathEngine();
  testCurriculumAndChallenges();
  testPedagogicalLiteratureFeatures();
  console.log('ALL TESTS PASSED');
}

main();
