'use strict';
const { _electron: electron }=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
(async()=>{
 const root=path.resolve(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'participant-appearance-'));
 const launch=()=>electron.launch({executablePath:path.join(root,'node_modules/electron/dist/electron'),args:['--no-sandbox','--password-store=basic',root],env:{...process.env,HOME:tmp,XDG_CONFIG_HOME:path.join(tmp,'config')}});
 let app;
 try{
  app=await launch();let page=await app.firstWindow();
  await page.locator('#app-settings-open').click();
  assert.equal(await page.locator('#appearance-preview .square').count(),81);
  assert.equal(await page.locator('#appearance-preview .piece').count(),13);
  await page.locator('#settings-board-style').selectOption('walnut_dark');
  await page.locator('#settings-piece-style').selectOption('modern_matte');
  await page.locator('#settings-piece-notation').selectOption('single');
  assert((await page.locator('#appearance-preview').evaluate(e=>getComputedStyle(e).backgroundImage)).includes('walnut_dark.png'));
  assert((await page.locator('#appearance-preview .image-piece').first().evaluate(e=>getComputedStyle(e).backgroundImage)).includes('/modern_matte/single/'));
  assert.equal(await page.locator('#board-style').inputValue(),'kaya_masa');
  await page.locator('#app-settings-cancel').click();
  await page.locator('#app-settings-open').click();
  assert.equal(await page.locator('#settings-board-style').inputValue(),'kaya_masa');
  await page.locator('#settings-board-style').selectOption('walnut_dark');
  await page.locator('#settings-piece-style').selectOption('modern_matte');
  await page.locator('#settings-piece-notation').selectOption('alphabet');
  assert.equal(await page.locator('#appearance-preview .alphabet').count(),13);
  await page.locator('#app-settings-form button[type=submit]').click();
  await page.locator('#app-settings').waitFor({state:'hidden'});
  assert.equal(await page.locator('#board-style').inputValue(),'walnut_dark');
  assert.equal(await page.locator('#piece-style').inputValue(),'modern_matte');
  assert.equal(await page.locator('#piece-notation').inputValue(),'alphabet');
  await app.close();app=await launch();page=await app.firstWindow();
  await page.locator('#app-settings-open').click();
  assert.equal(await page.locator('#settings-board-style').inputValue(),'walnut_dark');
  assert.equal(await page.locator('#settings-piece-style').inputValue(),'modern_matte');
  assert.equal(await page.locator('#settings-piece-notation').inputValue(),'alphabet');
  console.log('PASS: appearance preview, cancel, save and restart');
 }finally{if(app)await app.close();fs.rmSync(tmp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
