'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const {pathToFileURL} = require('node:url');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--mute-audio']});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:880}});
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror',err=>errors.push(String(err)));
    const target = process.argv[2] || 'index.html';
    const url = target.startsWith('https://') ? target : pathToFileURL(path.resolve(__dirname,'..',target)).href;
    const el = s=>page.locator(s);
    const both = el('.sc-both');
    const solo = el('.sc-solo');
    const answers = el('.sc-answers');
    const pick = (row,n)=>answers.nth(row).locator('button').nth(n).click();
    const value = n=>el('[data-value="'+n+'"]').click();
    const equations = ()=>el('.sc-solo bdi').allTextContents();
    const checked = ()=>el('.sc-feedback:not(:empty)').last().waitFor();
    const selected = ()=>el('.sc-answers [aria-pressed=true]').count();
    const samples = ()=>page.evaluate(()=>window.notes.splice(0));

    // Measure real Web Audio pitch automation without playing through the speakers.
    await page.addInitScript(()=>{
      window.notes=[];
      const create = AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator = function(...args) {
        const osc = create.apply(this,args);
        const set = osc.frequency.setValueAtTime.bind(osc.frequency);
        osc.frequency.setValueAtTime = (hz,t)=>{
          window.notes.push({hz,t});
          return set(hz,t);
        };
        return osc;
      };
    });
    async function audio(expected) {
      const notes = await samples();
      assert.equal(notes.length,expected.length*2);
      expected.forEach((y,i)=>{
        const note = notes[2*i];
        assert.ok(Math.abs(note.hz - 261.6256*2**(y/12))<0.001);
        assert.ok(Math.abs(note.t - notes[0].t - i*0.72)<1e-6);
      });
    }
    async function hidden(n) {
      await el('.sc-prediction').waitFor();
      assert.equal(await selected(),n);
      assert.equal(await el('.sc-line').count(),1);
      assert.equal(await el('.sc-solo:disabled').count(),2);
      assert.equal(await both.isDisabled(),n<2);
      assert.deepEqual(await el('.sc-readings td').allTextContents(),['0','1','2','?','?','?']);
      assert.deepEqual(await el('.sc-feedback').allTextContents(),['','']);
      assert.ok(!await page.evaluate(()=>SoundMath.audio.stopSequence));
    }
    await page.goto(url+'#lesson=3&step=1&compare=4');
    await hidden(0);
    assert.deepEqual(await equations(),['f(x) = x','g(x) = x + 2']);
    await pick(1,1);
    await hidden(1);
    await page.evaluate(()=>document.querySelectorAll('.sc-prediction button:disabled').forEach(b=>b.click()));
    await audio([]);
    await page.reload();
    await hidden(1);
    await pick(0,0);
    await hidden(2);
    await audio([]);
    await both.click();
    await audio([0,1,2,2,3,4]);
    assert.equal(await el('.sc-answers button:disabled').count(),6);
    assert.equal(await el('.sc-feedback:not(:empty)').count(),0);
    await both.click();
    await hidden(2);
    await both.click();
    await audio([0,1,2,2,3,4]);
    await el('td.sc-lit[data-beat="1-1"]').waitFor();
    await checked();
    assert.equal(await el('.sc-correct').count(),2);
    assert.match(await el('.sc-feedback').first().textContent(),/גבוה בטון שלם/);
    assert.deepEqual(await el('.sc-readings td').allTextContents(),['0','1','2','2','3','4']);
    await solo.first().click();
    await audio([0,1,2]);
    await solo.last().click();
    await audio([2,3,4]);
    await el('.sc-another').click();
    await hidden(0);
    assert.deepEqual(await equations(),['f(x) = x','g(x) = 2x']);
    await pick(0,1);
    await pick(1,0);
    await both.click();
    await audio([0,1,2,0,2,4]);
    await value(-1);
    await hidden(0);
    assert.deepEqual(await equations(),['f(x) = x','g(x) = −x']);
    await pick(0,1);
    await pick(1,2);
    await both.click();
    await audio([0,1,2,0,-1,-2]);
    await checked();
    assert.equal(await el('.sc-correct').count(),1);
    assert.match(await el('.sc-feedback').last().textContent(),/הכיוון התהפך/);
    await page.reload();
    await checked();
    assert.equal(await el('.sc-correct').count(),1);
    await audio([]);
    await el('#btnThemeToggle').click();
    for (const width of [1040,901,768,561,390,320]) {
      await page.setViewportSize({width,height:800});
      const overflow = await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.slope-compare,.sc-prediction,.sc-settings,.sc-end,.sc-switch,.sc-questions,.sc-solo')].map(e=>e.scrollWidth-e.clientWidth));
      assert.ok(Math.max(...overflow)<=1,width+': '+overflow);
    }
    await el('.sc-reset').click();
    await hidden(0);
    await value(0);
    assert.deepEqual(await equations(),['f(x) = x','g(x) = 0']);
    await pick(0,1);
    await pick(1,2);
    await both.click();
    await audio([0,1,2,0,0,0]);
    await checked();
    assert.equal(await el('.sc-correct').count(),2);
    assert.match(await el('.sc-feedback').last().textContent(),/קטן לאפס/);
    await el('.sc-another').click();
    await pick(0,1);
    await pick(1,1);
    await value(-2);
    await hidden(0);
    assert.deepEqual(await equations(),['f(x) = x','g(x) = x − 2']);
    await pick(0,2);
    await pick(1,1);
    await both.click();
    await audio([0,1,2,-2,-1,0]);
    await el('.sc-switch button').nth(2).click();
    await el('.sc-switch button').nth(3).click();
    await hidden(2);
    await both.click();
    await checked();
    assert.equal(await el('.sc-correct').count(),2);
    assert.ok(!await page.evaluate(()=>SoundMath.CourseApp.getState().completedSteps['3:1']));
    await el('.sc-next').click();
    await el('.sc-transfer .sc-next').click();
    assert.equal(await el('.slope-compare[open]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS prediction gating, b and m isolation, pitch, intervals, stop, retry, reload, mobile and lesson handoff');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
