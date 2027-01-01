'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const {pathToFileURL} = require('node:url');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:880}});
    page.setDefaultTimeout(6500);
    const errors = [];
    page.on('pageerror',err=>errors.push(String(err)));
    const target = process.argv[2] || 'index.html';
    const url = target.startsWith('https://') ? target : pathToFileURL(path.resolve(__dirname,'..',target)).href;
    const el = selector => page.locator(selector);
    const solo = el('.sc-solo');
    const active = el('.sc-graph .sc-lit');
    const q = el('.sc-question');
    const answer = (index, choice) => q.nth(index).locator('button').nth(choice).click();
    await page.goto(url+'#lesson=3&step=1');
    await solo.first().waitFor();
    assert.deepEqual(await el('.sc-questions td').allTextContents(),['3','4','5','0','2','4']);
    assert.equal(await el('.sc-graph [data-beat]').count(),6);
    await page.evaluate(() => {
      // Record actual oscillator automation, including the scheduled audio-clock times.
      const audio=SoundMath.audio;
      window.samples=[];
      const create=AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator=function(...args) {
        const osc=create.apply(this,args);
        const set=osc.frequency.setValueAtTime.bind(osc.frequency);
        osc.frequency.setValueAtTime=(hz,when)=>{
          window.samples.push({hz,when,type:osc.type});
          return set(hz,when);
        };
        return osc;
      };
      const play=audio.playStepNote;
      audio.playStepNote=function(y,x,opts){
        window.bus=opts.destination;
        return play.call(this,y,x,opts);
      };
    });
    async function verifyAudio(expected) {
      const samples=await page.evaluate(()=>window.samples.splice(0));
      assert.equal(samples.length,expected.length*2);
      expected.forEach((y,i)=>{
        const note=samples[i*2], harmonic=samples[i*2+1];
        assert.equal(note.type,'sine');
        assert.ok(Math.abs(note.hz - 261.6256 * 2 ** (y/12)) < 0.001);
        assert.equal(harmonic.hz,2*note.hz);
        assert.ok(Math.abs(note.when - samples[0].when - i*0.72) < 1e-6);
      });
    }
    await solo.first().click();
    await verifyAudio([3,4,5]);
    await el('.sc-graph .sc-lit[data-beat="0-1"]').waitFor();
    assert.equal(await el('td.sc-lit').textContent(),'4');
    await page.evaluate(()=>{window.oldBus=window.bus});
    await solo.last().click();
    await verifyAudio([0,2,4]);
    await el('.sc-graph .sc-lit[data-beat="1-0"]').waitFor();
    assert.equal(await el('td.sc-lit').textContent(),'0');
    await page.waitForFunction(()=>window.oldBus.gain.value < 0.001);
    await solo.last().click();
    assert.equal(await active.count(),0);
    await el('.sc-both').click();
    await verifyAudio([3,4,5,0,2,4]);
    for(const id of ['0-0','0-1','0-2','1-0','1-1','1-2']) {
      await el('.sc-graph .sc-lit[data-beat="'+id+'"]').waitFor();
      assert.equal(await el('td.sc-lit').getAttribute('data-beat'),id);
    }
    await el('.sc-playing').waitFor({state:'detached'});
    assert.equal(await active.count(),0);
    await answer(0,1);
    await answer(1,2);
    assert.equal(await el('.sc-correct').count(),0);
    assert.match(await el('.sc-feedback').first().textContent(),/עמודה/);
    assert.match(await el('.sc-feedback').last().textContent(),/שורה/);
    await answer(0,0);
    await answer(1,1);
    assert.equal(await el('.sc-correct').count(),2);
    assert.ok(!await page.evaluate(()=>SoundMath.CourseApp.getState().completedSteps['3:1']));
    await page.reload();
    await el('.sc-correct').first().waitFor();
    assert.equal(await el('.sc-correct').count(),2);
    await el('#btnThemeToggle').click();
    for(const width of [1024,768,390,320]) {
      await page.setViewportSize({width,height:800});
      const overflow=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.sc-questions,.sc-solo,.sc-transport,.slope-compare')].map(e=>e.scrollWidth-e.clientWidth));
      assert.ok(Math.max(...overflow)<=1,String(overflow));
    }
    await el('.sc-reset').click();
    assert.equal(await el('.sc-answers [aria-pressed="true"]').count(),0);
    await solo.first().click();
    await el('.sc-end .btn-primary').click();
    await page.waitForFunction(()=>!SoundMath.audio.stopSequence);
    assert.equal(await el('.slope-compare[open]').count(),0);
    await el('.iq-choices button').first().click();
    await el('.iq-begin').click();
    await el('#trialAnswer').fill('4');
    await el('#trialAnswer').press('Enter');
    await el('.iq-continue').waitFor();
    await el('.slope-compare summary').click();
    await answer(0,0);
    await page.reload();
    await el('.iq-continue').waitFor();
    assert.equal(await el('.sc-correct').count(),1);
    await solo.last().click();
    await page.goto(url+'#lesson=2&step=1');
    await el('.slope-compare').waitFor({state:'detached'});
    assert.ok(!await page.evaluate(()=>SoundMath.audio.stopSequence));
    assert.deepEqual(errors,[]);
    console.log('PASS slope comparison, Web Audio pitches & timing, same timbre, highlights, switching, reset, feedback, saved journal, mobile and navigation');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
