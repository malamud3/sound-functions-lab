'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
  try {
    const page=await browser.newPage({viewport:{width:360,height:800}});
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',err=>errors.push(String(err)));
    const target=process.argv[2]||'index.html';
    const url=target.startsWith('https://')?target:pathToFileURL(path.resolve(__dirname,'..',target)).href;
    const el=s=>page.locator(s);
    const click=(s,i=0)=>el(s).nth(i).click();
    const phase=()=>el('.iq-card').getAttribute('data-phase');
    const width=async()=>{
      const dims=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.iq-card,.iq-table,.iq-steps')].map(e=>e.scrollWidth-e.clientWidth));
      assert.ok(Math.max(...dims)<=2,String(dims));
    };
    const slider=async n=>el('#trialSlider').evaluate((e,v)=>{
      e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));
    },n);
    const run=async value=>{
      await el('#trialAnswer').fill(String(value));
      await el('#trialAnswer').press('Enter');
    };
    const unfinished=async key=>{
      assert.ok(!await page.evaluate(key=>SoundMath.CourseApp.getState().completedSteps[key],key));
    };
    const rows=[[0,0],[1,0,-1],[4,1,-2],[1,0,-1],[2,-2,0],[1,-2],[1,0,2],[0,2,0,-4]];
    const rules=[2,0,1,0,2,1,0,1];
    const tasks=[[-5,0],[3,6],[2,8],[3,4],['−1,5',-6],[4,-3],[-5,1],[-1,3]];
    for(let l=1;l<=8;l++){
      const i=l===8?0:1;
      await page.goto(url+'#lesson='+l+'&step='+i);
      await el('#stepHeading').getByText(await page.evaluate(l=>SoundMath.getLessonById(l).steps.find(s=>s.type==='inquiry').title,l)).waitFor();
      assert.equal(await phase(),'0');
      await width();
      await click('.iq-choices button',1);
      await click('.iq-begin');
      await width();
      if(l===1){
        await slider(-3);
        await click('.iq-listen');
        await run(0);
        assert.equal(await el('.iq-table tbody tr').count(),4);
        assert.ok(await el('.iq-steps button').nth(2).isDisabled());
        await click('.iq-continue');
        await click('.iq-zoom');
        assert.equal(await el('#btnGraphFocus').getAttribute('aria-pressed'),'true');
        await page.keyboard.press('Escape');
        assert.ok(await el('.iq-zoom').evaluate(e=>document.activeElement===e));
      }
      await run(55);
      const hint=await el('.iq-feedback').textContent();
      assert.ok(hint.length>10);
      await run(77);
      assert.notEqual(await el('.iq-feedback').textContent(),hint);
      await click('.iq-pick',0);
      await click('.iq-pick',1);
      assert.equal(await el('#trialAnswer').inputValue(),'77');
      for(const [index,expected] of rows[l-1].entries()){
        await run(expected);
        await width();
        if(index===0){
          await page.reload();
          assert.equal(await phase(),'1');
          assert.ok(await el('.iq-continue').isVisible());
        }
        await click('.iq-continue');
      }
      assert.equal(await phase(),'2');
      await width();
      await click('.iq-choices button',rules[l-1]);
      await el('.iq-note textarea').fill('נימוק לדוגמה');
      await click('.iq-apply');
      await width();
      await unfinished(l+':'+i);
      for(const [index,value] of tasks[l-1].entries()) await el('.iq-application input').nth(index).fill(String(value));
      await click('.iq-application button');
      assert.ok(await el('.iq-finish').isVisible());
      assert.match(await el('.iq-proof').textContent(),/נימוק לדוגמה/);
      await width();
      if(l===1){
        await page.reload();
        assert.ok(await el('.iq-finish').isVisible());
        await click('.iq-restart');
        assert.equal(await phase(),'0');
      }
      console.log('PASS investigation',l);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS mobile investigations, feedback, personal trial, graph, reload, new cases');
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
