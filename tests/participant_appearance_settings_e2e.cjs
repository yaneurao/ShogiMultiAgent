'use strict';
const { _electron: electron }=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
(async()=>{
 const root=path.resolve(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'participant-appearance-'));
 const launch=()=>electron.launch({executablePath:path.join(root,'node_modules/electron/dist/electron'),args:['--no-sandbox','--password-store=basic',root],env:{...process.env,HOME:tmp,XDG_CONFIG_HOME:path.join(tmp,'config')}});
 const showBoard=async page=>{await page.waitForFunction(()=>document.querySelector('#app-version').textContent);await page.evaluate(()=>{currentView='records';selected='record:appearance-test';games.set(selected,{revision:1,cursor:0,frames:[{ply:0,sfen:'lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1'}]});document.querySelector('#detail').hidden=false;drawGame();});};
 const setWidth=async(page,mode,value)=>page.locator('#settings-board-width-'+mode).evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));},value);
 let app;
 try{
  app=await launch();let page=await app.firstWindow();await showBoard(page);
  assert.equal(await page.locator('#stand-layout').inputValue(),'side');assert.equal(await page.locator('#app-version').textContent(),'Version 1.1.000');
  await page.locator('#appearance-open').click();assert(await page.locator('#appearance-dialog').evaluate(e=>e.open&&!e.matches(':modal')));
  assert.equal(await page.locator('#appearance-preview').count(),0);assert.equal(await page.locator('#settings-board-width-vertical').inputValue(),'29');assert.equal(await page.locator('#settings-board-width-side').inputValue(),'22');
  assert.equal(await page.locator('#settings-board-style option').count(),6);assert.equal(await page.locator('#settings-piece-style option').count(),7);
  await page.locator('#settings-board-style').selectOption('v12_kioh_kohaku');assert.equal(await page.locator('#board-style').inputValue(),'v12_kioh_kohaku');
  await page.locator('#settings-piece-style').selectOption('v12_classic_tsuge');await page.locator('#settings-piece-notation').selectOption('alphabet');await page.locator('#settings-piece-ink').selectOption('raised');
  assert((await page.locator('#board .v12-piece').first().evaluate(e=>e.style.backgroundImage)).includes('/classic_tsuge/raised.webp'));
  for(const width of [20,30]){await setWidth(page,'side',width);const actual=await page.locator('#board').evaluate(e=>e.getBoundingClientRect().width),expected=await page.evaluate(v=>innerWidth*v/100,width);assert(Math.abs(actual-expected)<3,`side ${width}%: ${actual} vs ${expected}`);}
  await page.locator('#settings-stand-layout').selectOption('vertical');assert.equal(await page.locator('#stand-layout').inputValue(),'vertical');
  for(const width of [20,40,60]){await setWidth(page,'vertical',width);const actual=await page.locator('#board').evaluate(e=>e.getBoundingClientRect().width),expected=await page.evaluate(v=>innerWidth*v/100,width);assert(Math.abs(actual-expected)<3,`vertical ${width}%: ${actual} vs ${expected}`);}
  await setWidth(page,'vertical',31);await setWidth(page,'side',28);
  const panel=page.locator('#appearance-dialog'),before=await panel.boundingBox(),handle=await page.locator('#appearance-drag-handle').boundingBox();await page.mouse.move(handle.x+30,handle.y+10);await page.mouse.down();await page.mouse.move(handle.x+130,handle.y-60,{steps:5});await page.mouse.up();const after=await panel.boundingBox();assert(Math.abs(after.x-before.x)>40&&Math.abs(after.y-before.y)>20,JSON.stringify({before,after,handle}));
  await page.locator('#board').click({position:{x:10,y:10}});assert(await panel.evaluate(e=>e.open));
  if(process.env.APPEARANCE_SCREENSHOT)await page.screenshot({path:process.env.APPEARANCE_SCREENSHOT});
  await page.locator('#appearance-close').click();await app.close();app=await launch();page=await app.firstWindow();await showBoard(page);
  assert.equal(await page.locator('#stand-layout').inputValue(),'vertical');await page.locator('#appearance-open').click();assert.equal(await page.locator('#settings-board-width-vertical').inputValue(),'31');assert.equal(await page.locator('#settings-board-width-side').inputValue(),'28');assert.equal(await page.locator('#settings-piece-notation').inputValue(),'alphabet');assert.equal(await page.locator('#settings-piece-ink').inputValue(),'raised');
  console.log('PASS: floating appearance settings, immediate updates, dragging, independent widths and restart');
 }finally{if(app)await app.close();fs.rmSync(tmp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
