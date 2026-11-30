'use strict';
const {waitForAsync}=require('./wait_for_async.cjs');
const {_electron:electron}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
(async()=>{
 const root=path.resolve(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'selfplay-reconnect-')),project=path.join(tmp,'project'),engine=path.join(tmp,'engine');
 fs.mkdirSync(project);fs.cpSync(path.join(root,'app'),path.join(project,'app'),{recursive:true});fs.copyFileSync(path.join(root,'package.json'),path.join(project,'package.json'));fs.mkdirSync(path.join(project,'agent'));fs.writeFileSync(engine,'engine');
 const fake=path.join(project,'agent','usi-agent');fs.writeFileSync(fake,`#!/usr/bin/env python3
import json,sys,time
cfg=json.loads(sys.stdin.readline())
def emit(**v): print(json.dumps(v),flush=True)
emit(event='state',state='waiting')
if cfg['name']=='A':
 time.sleep(.3)
 emit(event='match_found',game_id='game',black='A',white='B',side='black')
for line in sys.stdin:
 if line.strip()=='q': break
`);fs.chmodSync(fake,0o755);
 let app;
 try{
  app=await electron.launch({executablePath:path.join(root,'node_modules/electron/dist/electron'),args:['--no-sandbox','--password-store=basic',project],env:{...process.env,HOME:tmp,XDG_CONFIG_HOME:path.join(tmp,'config')}});
  const page=await app.firstWindow();
  await page.evaluate(()=>arena.saveAppSettings({disconnectSelfPlay:true,reconnectSelfPlay:true,reconnectSelfPlaySeconds:1,showInfoString:true,defaultRecordDir:''}));
  const ids=await page.evaluate(async engine=>{const b=await arena.save({label:'B',name:'B',host:'example:4081',engine,pool:'test',options:''});const a=await arena.save({label:'A',name:'A',host:'example:4081',engine,pool:'test',options:''});return {a,b};},engine);
  await page.evaluate(id=>arena.start(id),ids.b);await waitForAsync(page,async()=>(await arena.state()).sessions.some(s=>s.name==='B'&&s.status==='waiting'));
  await page.evaluate(id=>arena.start(id),ids.a);await waitForAsync(page,async()=>(await arena.state()).sessions.some(s=>s.name==='A'&&s.reconnectPending));
  await page.locator('#view-tab-participation').click();const row=page.locator('#sessions tr').filter({hasText:'A'});await row.locator('.state').filter({hasText:'再接続待ち'}).waitFor();await row.getByRole('button',{name:'閉じる'}).click();
  await page.waitForTimeout(1300);assert(!(await page.evaluate(()=>arena.state())).sessions.some(s=>s.name==='A'),'closing the row must cancel the timer');
  await page.evaluate(id=>arena.start(id),ids.a);await waitForAsync(page,async()=>(await arena.state()).sessions.some(s=>s.name==='A'&&s.reconnectPending));await page.evaluate(()=>arena.saveAppSettings({disconnectSelfPlay:true,reconnectSelfPlay:false,reconnectSelfPlaySeconds:1,showInfoString:true,defaultRecordDir:''}));await page.waitForTimeout(1300);let canceled=(await page.evaluate(()=>arena.state())).sessions.find(s=>s.name==='A');assert(canceled&&!canceled.reconnectPending&&!canceled.isActive,'disabling the option must cancel an existing timer');await page.evaluate(id=>arena.removeSession(id),canceled.id);
  await page.evaluate(()=>arena.saveAppSettings({disconnectSelfPlay:true,reconnectSelfPlay:false,reconnectSelfPlaySeconds:1,showInfoString:true,defaultRecordDir:''}));
  await page.evaluate(id=>arena.start(id),ids.a);await waitForAsync(page,async()=>(await arena.state()).sessions.some(s=>s.name==='A'&&!s.isActive&&s.forceRequested));
  await page.waitForTimeout(1300);const state=await page.evaluate(()=>arena.state());assert.equal(state.sessions.filter(s=>s.name==='A').length,1);assert(!state.sessions.find(s=>s.name==='A').reconnectPending);assert(!state.sessions.find(s=>s.name==='A').isActive);
  await page.evaluate(()=>arena.saveAppSettings({disconnectSelfPlay:true,reconnectSelfPlay:true,reconnectSelfPlaySeconds:1,showInfoString:true,defaultRecordDir:''}));
  await page.evaluate(async()=>{const state=await arena.state();await Promise.all(state.sessions.filter(s=>s.isActive).map(s=>arena.force(s.id)));});
  await page.waitForTimeout(1300);const manual=(await page.evaluate(()=>arena.state())).sessions.find(s=>s.name==='B');assert(manual&&!manual.isActive&&!manual.reconnectPending,'manual force must not schedule reconnect');
  console.log('PASS: closing a waiting row or disabling the option cancels reconnect');
 }finally{if(app)app.process().kill('SIGKILL');fs.rmSync(tmp,{recursive:true,force:true,maxRetries:10,retryDelay:100});}
})().catch(e=>{console.error(e);process.exitCode=1;});
