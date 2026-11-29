'use strict';
const {waitForAsync}=require('./wait_for_async.cjs');const {_electron:electron}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
(async()=>{const root=path.resolve(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'disabled-profiles-')),project=path.join(tmp,'project'),engine=path.join(tmp,'engine');fs.mkdirSync(project);fs.cpSync(path.join(root,'app'),path.join(project,'app'),{recursive:true});fs.copyFileSync(path.join(root,'package.json'),path.join(project,'package.json'));fs.mkdirSync(path.join(project,'agent'));fs.writeFileSync(engine,'engine');const fake=path.join(project,'agent','usi-agent');fs.writeFileSync(fake,`#!/usr/bin/env python3
import json,sys
json.loads(sys.stdin.readline())
def emit(event,**v):print(json.dumps(dict(event=event,**v)),flush=True)
emit('state',state='waiting')
for line in sys.stdin:
 if line.strip()=='q':emit('stopping',message='wait')
 elif line.strip()=='c':emit('resumed',message='resume')
`);fs.chmodSync(fake,0o755);const options={executablePath:path.join(root,'node_modules/electron/dist/electron'),args:['--no-sandbox','--password-store=basic',project],env:{...process.env,HOME:tmp,XDG_CONFIG_HOME:path.join(tmp,'config')}};let app;
try{app=await electron.launch(options);let page=await app.firstWindow();await page.evaluate(async engine=>{await arena.save({label:'Active',name:'Active',host:'example:4081',engine,pool:'test',options:''});await arena.save({label:'Unused',name:'Unused',host:'example:4081',engine,pool:'test',options:''});},engine);await page.locator('#view-tab-settings').click();const row=page.locator('#profiles tr').filter({hasText:'Unused'});await row.getByRole('button',{name:'編集'}).click();assert(!(await page.locator('[name=disabled]').isChecked()));await page.locator('[name=disabled]').check();await page.locator('#profile-form button[type=submit]').click();await page.waitForFunction(()=>!document.querySelector('#editor').open);await page.locator('#start-all').click();await page.waitForTimeout(1000);const state=await page.evaluate(()=>arena.state());assert.equal(state.profiles.find(p=>p.name==='Unused').disabled,true);assert(!state.sessions.some(s=>s.name==='Unused'));console.log('PASS: immediate bulk start honors disabled setting');}
finally{if(app)app.process().kill('SIGKILL');fs.rmSync(tmp,{recursive:true,force:true,maxRetries:10,retryDelay:100});}})().catch(e=>{console.error(e);process.exitCode=1;});
