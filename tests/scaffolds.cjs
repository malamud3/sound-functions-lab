'use strict';
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const NS=require('../js/data/course-curriculum.js');
require('../js/data/scaffolds.js');

const checkpoints=[];
let activities=0, warmups=0;
function validate(guide) {
  assert.ok(guide);
  for (const text of [guide.cue,guide.method,guide.example]) {
    assert.ok(text.trim().length>15 && !text.includes('@'),text);
  }
}
for (const lesson of NS.COURSE_LESSONS) {
  lesson.steps.forEach((step,i)=>{
    const guide=NS.Scaffolds.activity(lesson.id,i);
    if (['final_exam','graduation'].includes(step.type)) return assert.equal(guide,undefined);
    validate(guide);
    activities++;
    assert.equal(!!guide.checkpoint,step.type==='calculate');
    if(guide.checkpoint) checkpoints.push([lesson.id,i,guide.checkpoint]);
  });
  (NS.WARMUP_BANK[lesson.id]||[]).forEach((q,i)=>{
    validate(NS.Scaffolds.warmup(lesson.id,i));
    warmups++;
  });
}
for (let topic=1; topic<=10; topic++) {
  for (const later of [true,false]) validate(NS.Scaffolds.practice(topic,later));
}
assert.deepEqual([activities,warmups,checkpoints.length],[33,12,6]);

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844}});
    page.setDefaultTimeout(4500);
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    const target=process.argv[2]||'index.html';
    const url=target.startsWith('https://') ? target : pathToFileURL(path.resolve(__dirname,'..',target)).href;
    const field=page.locator('.calc-card input').first();
    const aid=page.locator('#stepControls .learning-aid');
    const next=aid.locator('.aid-next');
    const check=aid.locator('.aid-check input');
    const summary=aid.locator('summary');
    const feedback=aid.locator('.aid-result');
    const read=()=>page.evaluate(()=>{
      const {analytics,completedSteps}=SoundMath.CourseApp.getState();
      return {analytics,completedSteps};
    });
    for(const [lesson,i,expected] of checkpoints) {
      await page.goto(url+'#lesson='+lesson+'&step='+i);
      await page.getByText(NS.getLessonById(lesson).steps[i].title,{exact:true}).first().waitFor();
      await field.fill('47');
      const before=await read();
      await summary.click();
      assert.equal(await aid.locator('li').count(),1);
      await next.click();
      assert.equal(await aid.locator('li').count(),2);
      assert.equal(await aid.locator('.aid-check label').textContent(),expected.prompt);
      await check.fill('9');
      await check.press('Enter');
      assert.equal(await feedback.textContent(),expected.retry);
      await check.fill(String(expected.answer));
      await aid.locator('.aid-check button').click();
      assert.match(await feedback.textContent(),/✓/);
      await next.click();
      assert.equal(await aid.locator('li').count(),3);
      assert.ok(await aid.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
      await next.click();
      assert.ok(await check.isHidden());
      assert.equal(await field.inputValue(),'47');
      await summary.click();
      assert.equal(await check.inputValue(),String(expected.answer));
      await summary.click();
      before.analytics.hintsUsed++;
      assert.deepEqual(await read(),before);
    }
    await page.goto(url+'#lesson=3');
    await summary.click();
    assert.ok(await aid.locator('li').first().isVisible());
    await page.setViewportSize({width:1280,height:820});
    await page.locator('#btnTransfer').click();
    await page.locator('.silent-list button').first().click();
    await page.locator('.silent-body .learning-aid summary').click();
    assert.ok(await page.locator('.silent-body .learning-aid li').isVisible());
    await page.keyboard.press('Escape');
    await page.goto(url+'#lesson=1&step=0');
    await page.locator('.poe-card').waitFor();
    await summary.click();
    assert.ok(await page.locator('#btnCoursePlay').isDisabled());
    await page.locator('#btnTeacherMode').click();
    assert.match(await page.locator('#teacherGuide').getAttribute('href'),/teacher-guide\.html#l1$/);
    await page.locator('#btnTeacherReveal').click();
    assert.ok(await aid.isHidden());
    await page.locator('#btnTeacherMode').click();
    await page.goto(url+'#lesson=8&step=2');
    await page.locator('#stepHeading').getByText('מבדק מסכם').waitFor();
    assert.equal(await aid.count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS 33 activities, 12 warmups, 20 practice items, all six checkpoints, mobile, scores, teacher mode, exam');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1});
