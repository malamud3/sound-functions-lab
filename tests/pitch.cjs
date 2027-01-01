'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
  try {
    const target=process.argv[2]||'index.html';
    const url=target.startsWith('https://')?target:pathToFileURL(path.resolve(__dirname,'..',target)).href;
    const page=await browser.newPage({viewport:{width:1200,height:860},hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    page.setDefaultTimeout(5000);
    const el=sel=>page.locator(sel);
    const canvas=el('#courseCanvas');
    const yAt=(height,y)=>40+(6-y)*(height-80)/12;
    async function tapKey(surface,y) {
      await surface.scrollIntoViewIfNeeded();
      const rect=await surface.boundingBox();
      await surface.tap({position:{x:26,y:yAt(rect.height,y)}});
    }
    async function verify(value,playing=false) {
      const data=await page.evaluate(()=>{
        const cs=SoundMath.CourseApp.getState().step;
        return [cs.params.c,cs.fnA(-3),cs.fnA(5),cs.activePianoY,cs.pinnedPoints.map(p=>p.y),SoundMath.audio.voices[0].currentFreq];
      });
      assert.deepEqual(data.slice(0,4),Array(4).fill(value));
      assert.ok(data[4].every(y=>y===value));
      assert.equal(Number(await el('#linePitchSelect').inputValue()),value);
      const hz=261.6256*Math.pow(2,value/12);
      assert.ok((await el('#linePitchSelect option:checked').textContent()).includes(hz.toFixed(2)));
      assert.ok((await el('#stageEqA').textContent()).endsWith(String(value).replace('-', '−')));
      if(playing)assert.ok(Math.abs(data[5]-hz)<0.01);
      else assert.ok(Math.abs(await page.evaluate(()=>window.lastPitch)-hz)<0.01);
    }
    await page.goto(url+'#lesson=1&step=0');
    assert.equal(await el('#stageEqA').innerText(),'f(x) = 0');
    assert.match(await el('#coursePianoStatus').innerText(),/C4 · 261.63 Hz/);
    await el('.poe-card .choice-btn').first().click();
    await el('#btnCoursePlay').click();
    await page.waitForFunction(()=>SoundMath.audio.voices[0]?.active);
    assert.equal(await page.evaluate(()=>SoundMath.audio.voices[0].currentFreq),261.6256);
    await page.evaluate(()=>{
      const engine=SoundMath.audio;
      const original=engine.playStepNote;
      // Record the actual fundamental sent to the first Web Audio oscillator.
      const createOsc=engine.ctx.createOscillator.bind(engine.ctx);
      engine.ctx.createOscillator=function() {
        const osc=createOsc();
        const set=osc.frequency.setValueAtTime.bind(osc.frequency);
        osc.frequency.setValueAtTime=function(hz,t) {
          if(window.lastPitch===null) window.lastPitch=hz;
          return set(hz,t);
        };
        return osc;
      };
      engine.playStepNote=function(y,x,opts) {
        window.lastPitch=null;
        return original.call(this,y,x,opts);
      };
    });
    await page.goto(url+'#lesson=1&step=1');
    await el('#linePitchSelect').waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(250);
    assert.equal(await el('#linePitchSelect option').count(),21);
    await tapKey(canvas,5);
    await verify(5);
    await tapKey(canvas,-5);
    await verify(-5);
    await tapKey(canvas,-5);
    await verify(-5);
    const selected=async()=> (await el('#linePitchSelect option:checked').innerText()).replace(/[\u2066\u2069]/g,'');
    for (const [height, label] of [[-1,'B3 · 246.94 Hz'],[0,'C4 · 261.63 Hz'],[1,'C#4 · 277.18 Hz'],[2,'D4 · 293.66 Hz']]) {
      await el('#linePitchSelect').selectOption(String(height));
      await verify(height);
      assert.ok((await selected()).includes(label));
    }
    await el('#linePitchSelect').selectOption('4.5');
    await verify(4.5);
    assert.match(await selected(),/בין E4 ל־F4 · 339\.29 Hz/);
    assert.match(await el('#cTelNote').textContent(),/בין .*E4.*F4/);
    await el('.iq-choices button').first().click();
    await el('.iq-begin').click();
    await tapKey(canvas,2);
    await verify(2);
    assert.equal(await el('#trialSlider').inputValue(),'2');
    assert.deepEqual(await el('.iq-selected td').allTextContents(),['2','2','?']);
    await el('#trialAnswer').fill('17');
    await el('#linePitchHome').click();
    await verify(0);
    await tapKey(canvas,2);
    assert.equal(await el('#trialAnswer').inputValue(),'17');
    await el('#btnCoursePlay').click();
    await page.waitForFunction(()=>SoundMath.audio.voices[0]?.active);
    await verify(2,true);
    await el('#btnCourseReset').click();
    await canvas.scrollIntoViewIfNeeded();
    const rect=await canvas.boundingBox();
    const start=rect.x+rect.width/2;
    await page.mouse.move(start,rect.y+yAt(rect.height,2));
    await page.mouse.down();
    await page.mouse.move(start,rect.y+yAt(rect.height,-2),{steps:8});
    await page.mouse.up();
    await verify(-2);
    assert.equal(await el('#trialSlider').inputValue(),'-2');
    assert.ok(!await page.evaluate(()=>SoundMath.CourseApp.getState().completedSteps['1:1']));
    await page.setViewportSize({width:360,height:815});
    await page.waitForTimeout(250);
    await tapKey(canvas,3);
    await verify(3);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
    await page.reload();
    assert.equal(await el('#linePitchSelect').inputValue(),'3');
    await el('#btnToggleFreeLab').click();
    await el('.preset-btn').first().click();
    if(!await el('.lab-options').evaluate(e=>e.open))await el('.lab-options summary').click();
    await el('[data-freelayer="showPianoAxis"]').click();
    await page.waitForTimeout(220);
    await tapKey(el('#freeCanvas'),-4);
    assert.equal(await el('#freeSliders input').inputValue(),'-4');
    assert.match(await el('#freeEqDisplay').innerText(),/−4/);
    assert.match(await el('#freeReadout').innerText(),/207\.65 Hz/);
    await el('#btnBackToCourse').click();
    await page.goto(url+'#lesson=1&step=2');
    await el('.calc-card').waitFor();
    assert.ok(await el('#linePitch').isHidden());
    assert.equal(await page.evaluate(()=>SoundMath.CourseApp.getState().step.selectLinePitch),null);
    assert.deepEqual(errors,[]);
    console.log('PASS C4, key taps, semitone selector, quarter tones, repeat, playback, vertical drag, table, mobile, persistence, free lab');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
