'use strict';
const {_electron:electron}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
(async()=>{const root=path.resolve(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'board-layout-')),project=path.join(tmp,'project'),engine=path.join(tmp,'engine');fs.mkdirSync(project);fs.cpSync(path.join(root,'app'),path.join(project,'app'),{recursive:true});fs.copyFileSync(path.join(root,'package.json'),path.join(project,'package.json'));fs.mkdirSync(path.join(project,'agent'));fs.writeFileSync(engine,'engine');const fake=path.join(project,'agent','usi-agent');fs.writeFileSync(fake,`#!/usr/bin/env python3
import json,sys
json.loads(sys.stdin.readline())
s0='lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b P 1'
s1='lnsgkgsnl/1r5b1/ppppppppp/9/9/2P6/PP1PPPPPP/1B5R1/LNSGKGSNL w p 2'
s2='lnsgkgsnl/1r5b1/ppppppppp/9/4p4/2P6/PP1PPPPPP/1B5R1/LNSGKGSNL b - 3'
frames=[dict(sfen=s0,ply=112,clocks=[300,600]),dict(sfen=s1,ply=113,move='7g7f',clocks=[290,600]),dict(sfen=s2,ply=114,move='P*5e',clocks=[290,590])]
print(json.dumps(dict(event='game_started',side='black',game_id='layout',black='A_Very_Long_Player_Name_0123456789',white='Another_Long_Player_Name_9876543210',sfen=s2,ply=114,black_unused='',frames=frames,clocks=[290,590],byoyomi=10)),flush=True)
sys.stdin.readline()
`);fs.chmodSync(fake,0o755);let app;try{app=await electron.launch({executablePath:path.join(root,'node_modules/electron/dist/electron'),args:['--no-sandbox','--password-store=basic',project],env:{...process.env,HOME:tmp,XDG_CONFIG_HOME:path.join(tmp,'config')}});const page=await app.firstWindow();const id=await page.evaluate(engine=>arena.save({label:'test',name:'Test',host:'example:4081',engine,pool:'test',options:''}),engine);await page.evaluate(id=>arena.start(id),id);await page.locator('#view-tab-participation').click();await page.locator('#sessions tr').first().getByRole('button',{name:'盤面'}).click();await page.waitForFunction(()=>document.querySelector('#ply-input').value==='114');await page.evaluate(()=>document.activeElement.blur());
 await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('#ply-input').inputValue(),'113');
 await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('#ply-input').inputValue(),'112');
 await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#ply-input').inputValue(),'113');
 await page.keyboard.press('Shift+ArrowRight');assert.equal(await page.locator('#ply-input').inputValue(),'113');
 await page.locator('#next').focus();await page.keyboard.press('ArrowUp');assert.equal(await page.locator('#ply-input').inputValue(),'112');await page.keyboard.press('ArrowDown');assert.equal(await page.locator('#ply-input').inputValue(),'113');
 await page.locator('#ply-input').focus();await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#ply-input').inputValue(),'113');
 await page.locator('#appearance-open').click();await page.locator('#settings-board-style').focus();await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#ply-input').inputValue(),'113');await page.locator('#appearance-cancel').click();
 await page.locator('#app-settings-open').click();await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#ply-input').inputValue(),'113');await page.locator('#app-settings-cancel').click();
 await page.evaluate(()=>document.activeElement.blur());await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#ply-input').inputValue(),'114');
 await page.locator('#view-tab-settings').click();const prevented=await page.evaluate(()=>{const e=new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true,cancelable:true});document.body.dispatchEvent(e);return e.defaultPrevented;});assert.equal(prevented,false);assert.equal(await page.locator('#ply-input').inputValue(),'114');
 console.log('PASS: participant board arrow shortcuts respect inputs, dialogs and views');}finally{if(app)app.process().kill('SIGKILL');fs.rmSync(tmp,{recursive:true,force:true,maxRetries:10,retryDelay:100});}})().catch(e=>{console.error(e);process.exitCode=1;});
