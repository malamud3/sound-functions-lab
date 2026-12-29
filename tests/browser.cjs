'use strict';
const {chromium} = require('playwright-core');
const {pathToFileURL} = require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 try {
 const page=await b.newPage({viewport:{width:1280,height:820}});
 page.setDefaultTimeout(9000);
 const errors=[];
 page.on('pageerror',e=>{errors.push(String(e));console.error(e)});
 const url=pathToFileURL(path.resolve(__dirname,'..',process.argv[2]||'index.html')).href;
 const find=s=>page.locator(s);
 const click=async(s,n=0)=>find(s).nth(n).click();
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(SoundMath.Storage.STORAGE_KEY)));
 const goto=async(l,i)=>{await page.goto(url+'#lesson='+l+(i===undefined?'':'&step='+i));await page.waitForTimeout(90)};
 async function play(id=''){
  await click('#btnCoursePlay'+id);
  await page.waitForSelector('#courseStage.is-playing',{timeout:1500});
  await page.waitForSelector('#courseStage.is-playing',{state:'detached',timeout:22000});
 }
 async function slider(n,v) {
   await find('#stepControls input[type=range]').nth(n).evaluate((input,num)=>{input.value=num;input.dispatchEvent(new Event('input',{bubbles:true}))},v);
 }
 await goto(8,2);
 assert.deepEqual((await read()).completedSteps,{});
 assert.match(await find('.grad-card h3').innerText(),/ביניים/);
 const items=await page.evaluate(()=>SoundMath.COURSE_LESSONS.map(l=>l.steps.map(s=>[s.type,!!s.predict])));
 for(const [li,lesson] of items.entries()){
  const l=li+1;
  if(l>2){
   await goto(l);
   for(let j=0;j<2;j++){
    await play();
    await click('#stepControls .choice-btn');
    await click('#stepControls .btn-primary:visible');
   }
   assert.ok((await read()).completedWarmups[l]);
  }
  for(const [idx,[kind,poe]] of lesson.entries()){
   console.log('Lesson',l,idx,kind);
   await goto(l,idx);
   if(poe){
    assert.ok(await find('#btnCoursePlay').isDisabled());
    assert.ok(!await find('#stepControls .insight-box:visible').count());
    assert.ok(!await find('#stepControls .val-table:visible').count());
    await click('.poe-card .choice-btn');
    await play();
    assert.ok(await find('.poe-card .insight-box').isVisible());
    if(l===5)assert.equal(await find('.val-table thead th').count(),4);
   }
   if(kind==='explore'){
    if(l===2){for(let j=0;j<16;j++)await page.keyboard.press('ArrowRight');}
    else if(l===6){
     await click('.scaffold-fade-bar button');
     await find('.val-table tbody tr').nth(2).press('Enter');
     assert.match(await find('#cTelSlope').innerText(),/שפיץ/);
    }
    else await slider(0,({1:-2,3:2,5:-0.4,8:9})[l]);
   }
   if(kind==='explore_gallery')for(let j=0;j<4;j++){await click('.gallery-btn',j);await play()}
   if(kind==='duet_listen'&&!poe)await play();
   if(kind==='tune'){
    await play();await slider(0,0.75);await slider(1,-1);
    await click('#stepControls .btn-primary');
   }
   if(['quiz','pairs','sketch_quiz','final_exam'].includes(kind)){
    for(let n=0;n<(kind==='final_exam'?4:1);n++){
     assert.ok(await find('#stepControls .choice-btn').first().isDisabled());
     await play();
     if(kind==='pairs'){
       assert.ok(await find('#stepControls .choice-btn').first().isDisabled());
       await play('B');
     }
     await click('.conf-btn',2);
     await click('#stepControls .choice-btn');
     if(kind==='final_exam')await click('#stepControls .btn-primary:visible');
     else await click('.self-explain-box .choice-btn');
    }
   }
   if(idx===lesson.length-1&&l<8){
    assert.ok(await find('#lessonReview').isVisible());
    await click('.exit-ticket-card .btn-secondary');
    assert.ok(!(await read()).exitTickets[l]);
    await click('.exit-chip');await click('.exit-ticket-card .btn-secondary');
    assert.ok((await read()).exitTickets[l].chip);
   }
   assert.ok((await read()).completedSteps[l+':'+idx],'not counted '+l+':'+idx);
  }
 }
 assert.equal(Object.keys((await read()).completedSteps).length,25);
 assert.equal((await read()).lastExamTotal,4);
 assert.match(await find('#headerStepProgress').innerText(),/100%/);
 assert.equal(errors.length,0);
 console.log('PASS all 25 course steps, 12 warmup questions, 7 exit tickets and final result');
 } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
