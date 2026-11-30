'use strict';
const { _electron: electron } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');

(async () => {
 const root = path.resolve(__dirname, '..');
 const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'participant-score-column-'));
 let app;
 try {
  app = await electron.launch({executablePath:path.join(root,'node_modules/electron/dist/electron'),args:['--no-sandbox','--password-store=basic',root],env:{...process.env,HOME:tmp,XDG_CONFIG_HOME:path.join(tmp,'config')}});
  const page = await app.firstWindow();
  await page.locator('#view-tab-participation').click();
  const state = await page.evaluate(() => arena.state());
  state.sessions = [{id:'score-test',profileId:'none',label:'設定名',name:'Player',opponent:'Opponent',host:'example:4081',status:'waiting',isActive:false,gameInProgress:false,side:'black',ply:10,score:'100',log:[]}];
  for (const width of [1100, 1600]) {
   await app.evaluate(({BrowserWindow}, width) => BrowserWindow.getAllWindows()[0].setSize(width, 860), width);
   await page.waitForFunction(width => window.innerWidth === width, width);
   const measure = async score => page.evaluate(({state,score}) => {
    state.sessions[0].score=score; render(state);
    const cells=[...document.querySelector('#sessions tr').cells];
    return {widths:cells.map(cell=>cell.getBoundingClientRect().width),scoreWidth:cells[7].clientWidth,scoreContent:cells[7].scrollWidth};
   }, {state,score});
   const normal=await measure('100');
   for (const score of ['詰み 21', '詰み -999']) {
    const mate=await measure(score);
    assert(mate.scoreContent<=mate.scoreWidth, `${score} overflows at ${width}px`);
    assert(normal.widths.every((value,i)=>Math.abs(value-mate.widths[i])<0.5), `column widths change at ${width}px: ${normal.widths} -> ${mate.widths}`);
   }
  }
  console.log('PASS: mate scores fit without shifting participant columns');
 } finally {
  if(app) await app.close();
  fs.rmSync(tmp,{recursive:true,force:true,maxRetries:10,retryDelay:100});
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
