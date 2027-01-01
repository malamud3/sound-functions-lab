'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const {pathToFileURL} = require('node:url');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:900}});
    page.setDefaultTimeout(6500);
    const errors = [];
    page.on('pageerror',e=>errors.push(String(e)));
    const target = process.argv[2] || 'index.html';
    const url = target.startsWith('https://') ? target : pathToFileURL(path.resolve(__dirname,'..',target)).href;
    const el = s=>page.locator(s);
    const tabs = el('.sc-switch button');
    const choose = i=>el('.sc-answers button').nth(i).click();
    const field = i=>el('.sc-transfer input').nth(i);
    const reason = el('.sc-reason textarea');
    const hint = el('.sc-triangle-toggle');
    const verify = ()=>el('.sc-verify').click();
    const feedback = el('.sc-feedback');
    const silent = async()=>{
      assert.ok(await el('#courseStage').isHidden());
      assert.equal(await el('.sc-solo,.sc-both,.sc-playing,.iq-listen:visible').count(),0);
      assert.ok(!await page.evaluate(()=>SoundMath.audio.stopSequence || SoundMath.CourseApp.getState().step.isPlaying));
    };
    await page.addInitScript(()=>{
      window.played = 0;
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function(...args) {
        window.played++;
        return start.apply(this,args);
      };
    });

    await page.goto(url+'#lesson=3&step=1&compare=5');
    await el('.sc-transfer').waitFor();
    await silent();
    assert.equal(await tabs.nth(4).getAttribute('aria-pressed'),'true');
    assert.deepEqual(await el('.sc-equation bdi').allTextContents(),['f(x) = 3x − 2','g(x) = 2x + 1']);
    const actual = await el('.sc-line polyline').evaluateAll(lines=>lines.map(line=>
      Array.from(line.points,p=>[(p.x-42)/158,(178-p.y)/30])));
    assert.deepEqual(actual,[[[0,-2],[1,1],[2,4]],[[0,1],[1,3],[2,5]]]);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');
    await page.evaluate(()=>document.querySelector('#btnCoursePlay').click());
    await el('.sc-graph').click();
    await silent();
    assert.equal(await el('.sc-triangles').getAttribute('visibility'),'hidden');
    await hint.click();
    assert.equal(await el('.sc-triangles').getAttribute('visibility'),'visible');
    assert.deepEqual(await el('.sc-delta').allTextContents(),['Δy = ?','Δy = ?']);
    await verify();
    assert.match(await feedback.innerText(),/בחרו/);
    await choose(1);
    await field(0).fill('3');
    await verify();
    assert.match(await feedback.innerText(),/שתי יחידות/);
    assert.equal(await field(0).getAttribute('aria-invalid'),'true');
    for (const [i,v] of ['6','4','-2','2'].entries()) await field(i).fill(v);
    await verify();
    assert.match(await feedback.innerText(),/שמכפיל/);
    await field(2).fill('6/2');
    await reason.fill('  ');
    await verify();
    assert.match(await feedback.innerText(),/נמקו/);
    const draft = 'בגרף השינוי הוא 6 לעומת 4. במשוואות המקדמים הם 3 ו־2.';
    await reason.fill(draft);
    await verify();
    assert.match(await feedback.innerText(),/ב׳ גבוה/);
    assert.equal(await el('.sc-correct').count(),0);
    await choose(0);
    assert.equal(await feedback.innerText(),'');
    await verify();
    assert.equal(await el('.sc-correct').count(),1);
    assert.match(await feedback.innerText(),/6 ÷ 2 = 3/);
    assert.match(await feedback.innerText(),/4 ÷ 2 = 2/);
    assert.deepEqual(await el('.sc-delta').allTextContents(),['Δy = 6','Δy = 4']);
    assert.equal(await page.evaluate(()=>window.played),0);
    assert.ok(!await page.evaluate(()=>SoundMath.CourseApp.getState().completedSteps['3:1']));

    await page.reload();
    await el('.sc-correct').waitFor();
    assert.equal(await reason.inputValue(),draft);
    assert.equal(await field(2).inputValue(),'6/2');
    await el('#btnTeacherMode').click();
    await el('#btnTeacherReveal').click();
    assert.ok(await feedback.isHidden());
    assert.ok(await hint.isHidden());
    await el('#btnTeacherReveal').click();
    await el('#btnTeacherMode').click();
    await el('#btnThemeToggle').click();
    await hint.click();
    for (const width of [1080,1024,901,768,561,390,320]) {
      await page.setViewportSize({width,height:820});
      const fits = await page.evaluate(()=>{
        const group = document.querySelector('.sc-switch').getBoundingClientRect();
        const heading = document.querySelector('.slope-compare summary span').getBoundingClientRect();
        return (group.right<=heading.left || group.top>=heading.bottom) &&
          [document.documentElement,...document.querySelectorAll('.sc-switch,.sc-transfer,.sc-questions,.sc-equation,.sc-end')].every(e=>e.scrollWidth-e.clientWidth<=1);
      });
      assert.ok(fits,'overflow or tab collision at '+width);
    }
    await el('.sc-reset').click();
    assert.equal(await reason.inputValue(),'');
    assert.equal(await field(2).inputValue(),'');
    assert.equal(await el('.sc-answers [aria-pressed=true]').count(),0);
    assert.equal(await el('.sc-triangles').getAttribute('visibility'),'hidden');
    assert.equal(await page.evaluate(()=>window.played),0);

    // Entering the silent task from a playing example must stop the old track.
    await tabs.first().click();
    await el('.sc-solo').first().click();
    await el('.sc-playing').waitFor();
    assert.ok(await page.evaluate(()=>window.played>0));
    await tabs.nth(4).click();
    await silent();
    assert.match(page.url(),/compare=5/);
    await el('.sc-next').click();
    await el('#courseStage').waitFor();
    await el('#btnCoursePlay').click();
    await el('#courseStage.is-playing').waitFor();
    await el('.slope-compare summary').click();
    await el('#courseStage.is-playing').waitFor({state:'detached'});
    await silent();
    await tabs.nth(3).click();
    await el('.sc-next').click();
    await silent();
    await page.goto(url+'#lesson=2&step=1');
    await el('#courseStage').waitFor();
    assert.equal(await el('.sc-transfer').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS silent slope transfer, graph, equation evidence, written draft, hints, retry, teacher mode, mobile and audio isolation');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
