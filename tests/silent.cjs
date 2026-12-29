const {chromium}=require('playwright-core');
const assert=require('assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
try{
const page=await browser.newPage({viewport:{width:1280,height:820}});
const errors=[];
page.setDefaultTimeout(4000);
page.on('pageerror',e=>{errors.push(e);console.error(e)});
const url=pathToFileURL(path.resolve(__dirname, '..', process.argv[2] || 'index.html')).href;
const l=s=>page.locator(s);
const click=async(s,n=0)=>l(s).nth(n).click();
await page.goto(url+'#lesson=2&step=0');
await page.waitForTimeout(400);

await click('#btnTransfer');await click('.silent-list button',1);

await click('dialog .btn-primary');
assert.ok(await l('.silent-feedback').isVisible());
await page.keyboard.press('Escape');
const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(SoundMath.Storage.STORAGE_KEY+'_silent')));
const v=await read();
await click('#btnTransfer');await click('.silent-list button');await click('dialog .btn-primary');
assert.deepEqual(await read(),v);
await page.keyboard.press('Escape');
await page.goto(url+'#lesson=8&step=3');
await page.waitForTimeout(150);
for(const round of [0,1]) {
 if(round===1){
  const t=Date.now()+25*3600*1000;
  await page.clock.setFixedTime(new Date(t));
  await page.reload(); await page.waitForTimeout(100);
  assert.ok((await l('#btnTransfer').innerText()).includes('10'));
 }
 await click('.grad-card .mastery-section button');
 for(let i=0;i<10;i++){
  await click('.silent-list .choice-btn',i);
  await click('.silent-list button',0);
  await l('.silent-reason').fill('test-example');
  await click('dialog .btn-primary');
  assert.ok((await l('.silent-feedback').innerText()).length>20);
  await click('.silent-actions .btn-secondary');
 }
 await page.keyboard.press('Escape');
}
const ds=await read();
assert.ok(!JSON.stringify(ds).includes('test-example'));
assert.equal(Object.values(ds).filter(v=>typeof v.later==='boolean').length,10);
await click('#btnThemeToggle');
await page.setViewportSize({width:390,height:844});
for (let lesson=1;lesson<=8;lesson++){
 const length=await page.evaluate(l=>SoundMath.getLessonById(l).steps.length,lesson);
 for(let step=0;step<length;step++){
 await page.goto(url+'#lesson='+lesson+'&step='+step);
 await page.waitForTimeout(120);
 const dim=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth,...['.lesson-card','#stepControls','.course-stage'].map(x=>{let e=document.querySelector(x);return e.scrollWidth-e.clientWidth})]);
 if(dim[0]>dim[1]||Math.max(...dim.slice(2))>4)throw Error('overflow '+lesson+' '+step+' '+dim);

 }
}
await click('#btnTransfer');
await page.keyboard.press('Escape');
await click('#btnToggleFreeLab'); await page.waitForTimeout(160);
await click('#freePresetList .preset-btn',3);
console.log('lab',await l('#freeEqDisplay').innerText());
await click('#btnFreeModeReel');await click('#btnFreeModeLab');await click('#btnBackToCourse');
page.once('dialog', d=>d.accept());
await click('#btnOpenMap');await click('#btnResetProgress');
assert.equal(await read(),null);
assert.equal(errors.length,0);
console.log('PASS all 20 silent questions, local persistence, simulation of 25h, dashboard, free lab, reset, narrow layout scan');
}finally{await browser.close()}
})();
