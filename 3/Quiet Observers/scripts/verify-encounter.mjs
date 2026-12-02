import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
try {
 const page = await browser.newPage({viewport:{width:960,height:640}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
 await page.goto('http://127.0.0.1:5174');
 await page.waitForFunction(()=>window.__meadow?.stats.time>0,{},{timeout:60000});
 await page.locator('#quality').selectOption('low');
 await page.locator('#quality').blur();
 const stats=()=>page.evaluate(()=>window.__meadow.stats);
 assert.equal((await stats()).robots[1].position[2],-36);
 await page.keyboard.down('ArrowLeft');
 await page.waitForFunction(()=>window.__meadow.stats.robots[0].position[0]<-7.5,{},{timeout:60000});
 await page.keyboard.up('ArrowLeft');
 await page.keyboard.down('ArrowUp');
 await page.waitForFunction(()=>window.__meadow.stats.encounter.phase==='talking',{},{timeout:120000});
 await page.keyboard.up('ArrowUp');
 assert.equal(await page.locator('#dialogue').isVisible(),true);
 await page.waitForTimeout(2500);
 await page.screenshot({path:'.qa/encounter-conversation.png'});
 const before=(await stats()).robots[0].position;
 await page.keyboard.down('ArrowDown');await page.waitForTimeout(300);await page.keyboard.up('ArrowDown');
 assert.deepEqual((await stats()).robots[0].position,before);
 for(let i=0;i<7;i++) {await page.keyboard.press('Enter');await page.waitForTimeout(100);}
 assert.equal((await stats()).encounter.phase,'leaving');
 const departure=(await stats()).robots[1].position[2];
 await page.waitForFunction(z=>window.__meadow.stats.robots[1].position[2]<z-2,departure,{timeout:60000});
 assert.deepEqual((await stats()).robots[0].position,before);
 await page.screenshot({path:'.qa/encounter-departure.png'});
 await page.waitForFunction(()=>window.__meadow.stats.encounter.phase==='ended',{},{timeout:180000});
 await page.locator('#restart').click();
 assert.equal((await stats()).encounter.phase,'exploring');
 assert.deepEqual((await stats()).robots[0].position,[2.7,0,0]);
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'.qa/encounter-mobile.png'});
 assert.deepEqual(errors,[]);
 console.log('PASS: distant placement, arrow walking, proximity dialogue, movement lock, seven dialogue lines, autonomous departure, stationary player, replay, mobile layout, no browser errors');
} finally { await browser.close(); }
