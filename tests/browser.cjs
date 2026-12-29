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
 await goto(8,3);
 assert.deepEqual((await read()).completedSteps,{});
 assert.match(await find('.grad-card h3').innerText(),/ביניים/);
 const items=await page.evaluate(()=>SoundMath.COURSE_LESSONS.map(l=>l.steps.map(s=>[s.type,!!s.predict])));
 for(const [li,lesson] of items.entries()){
  const l=li+1;
  if(l>2){
   await goto(l);
   for(let j=0;j<2;j++){
    assert.ok(await find('#stepControls .choice-btn').first().isEnabled());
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
    if(l===5)assert.equal(await find('.val-table thead th').count(),5);
   }
   if(kind==='inquiry'){
     const data=[
       [[0,0],2,[-5,0]], [[1,0,-1],0,[3,6]], [[4,1,-2],1,[2,8]], [[1,0,-1],0,[3,4]],
       [[2,-2,0],2,['-3/2',-6]], [[1,-2],1,[4,-3]], [[1,0,2],0,[-5,1]], [[0,2,0,-4],1,[-1,3]]
     ][l-1];
     const [values,rule,application]=data;
     const notDone=async()=>assert.ok(!(await read()).completedSteps[l+':'+idx]);
     assert.ok(await find('.iq-begin').isDisabled());
     await click('.iq-choices button');await click('.iq-begin');
     if(l===4)await play();
     await notDone();
     assert.ok(await find('.iq-steps button').nth(2).isDisabled());
     for(const value of values){
       await find('#trialAnswer').fill(String(value));
       await click('.iq-entry button');
       await click('.iq-continue');
     }
     await click('.iq-choices button',(rule+1)%3);
     assert.ok(await find('.iq-feedback').isVisible());
     await click('.iq-choices button',rule);
     await click('.iq-apply');
     const inputs=find('.iq-application input');
     await inputs.first().fill(String(application[0]));
     await inputs.last().fill('99');
     await click('.iq-application button');
     assert.equal(await find('.iq-application input[aria-invalid=true]').count(),1);
     await notDone();
     await inputs.last().fill(String(application[1]));
     await click('.iq-application button');
     assert.ok(await find('.iq-finish').isVisible());
   }
   if(kind==='calculate'){
     const expected = {1:['1','2','6'],4:['2','3','4'],5:['1/2','1.5','2'],6:['1','3','3'],7:['−0.73','2.73'],8:['2','4','1','3']}[l];
     if(l===1)assert.equal(await find('.calc-card td').allTextContents().then(values=>values.filter(v=>v==='?').length),2);
     const inputs = find('.calc-card input');
     assert.equal(await inputs.count(),expected.length);
     await click('.calc-card button');
     assert.ok(await find('.calc-card details').isHidden());
     for(let i=0;i<expected.length;i++) await inputs.nth(i).fill(i ? expected[i] : '98');
     await click('.calc-card button');
     assert.equal(await find('.calc-card input[aria-invalid=true]').count(),1);
     assert.ok(!(await read()).completedSteps[l+':'+idx]);
     await inputs.first().fill(expected[0]);
     await click('.calc-card button');
     assert.ok(await find('.calc-card details p').isVisible());
   }
   if(kind==='build_linear'){
     for(const [i,[m,b]] of [[1,1],[-2,2],[null,3]].entries()){
       await click('.build-mode-btn',i);
       if(m!==null)await find('[aria-label="שיפוע m"]').fill(String(m));
       await find('[aria-label="מספר חופשי b"]').fill(String(b));
       await click('.build-input-row .btn-primary');
       assert.equal(await find('.build-mode-btn.solved').count(),i+1);
       if(i<2)assert.ok(!(await read()).completedSteps[l+':'+idx]);
     }
   }
   if(kind==='explore_gallery'){
     for(let j=0;j<4;j++){
       await click('.gallery-btn',j);
       if(j===3)await play();
       await click('.gallery-check .choice-btn',[2,3,0,1][j]);
     }
     assert.ok(!(await read()).completedSteps[l+':'+idx]);
     await click('.gallery-check .choice-btn',1);
   }
   if(kind==='duet_listen'&&!poe)await play();
   if(kind==='tune'){
    await play();await slider(0,0.75);await slider(1,-1);
    await click('#stepControls .btn-primary');
   }
   if(['quiz','pairs','sketch_quiz','final_exam'].includes(kind)){
    for(let n=0;n<(kind==='final_exam'?8:1);n++){
     const needsAudio=['pairs','sketch_quiz'].includes(kind);
     assert.equal(await find('#stepControls .choice-btn').first().isDisabled(),needsAudio);
     if(needsAudio)await play();
     if(kind==='pairs'){
       assert.ok(await find('#stepControls .choice-btn').first().isDisabled());
       await play('B');
     }
     await click('.conf-btn',2);
     if(kind==='final_exam'){
       const answers=['−2','x > 4','y = 0.5x + 1','y = x − 1','הפונקציה עולה ונשארת שלילית','מקסימום ב־(3, 2)','1 < x < 3','אחרי שנייה ואחרי 3 שניות'];
       const choices=find('#stepControls .choice-btn span:not(.choice-key)');
       const answer=(await choices.allTextContents()).findIndex(x=>x.replace(/[\u2066\u2069]/g,'')===answers[n]);
       assert.ok(answer>=0,answers[n]);
       await choices.nth(answer).click();
       assert.ok(await find('.choice-btn.correct').isVisible());
       await click('#stepControls .btn-primary:visible');
     }else{
       await click('#stepControls .choice-btn');
       assert.ok(await find('#stepControls .insight-box').isHidden());
       await click('.self-explain-box .choice-btn');
       assert.ok(await find('#stepControls .insight-box').isVisible());
     }
    }
   }
   if(idx===lesson.length-1){
    assert.ok(await find('#lessonReview').isVisible());
    await click('.exit-ticket-card .btn-secondary');
    assert.ok(!(await read()).exitTickets[l]);
    await find('.exit-ticket-card input').fill('נימוק לדוגמה');await click('.exit-ticket-card .btn-secondary');
    assert.ok((await read()).exitTickets[l].note);
   }
   assert.ok((await read()).completedSteps[l+':'+idx],'not counted '+l+':'+idx);
  }
 }
 assert.equal(Object.keys((await read()).completedSteps).length,35);
 assert.equal((await read()).lastExamTotal,8);
 assert.equal((await read()).lastExamScore,8);
 assert.match(await find('#headerStepProgress').innerText(),/100%/);
 assert.equal(errors.length,0);
 console.log('PASS all 35 course steps, 12 warmup questions, 8 exit tickets and final result');
 } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
