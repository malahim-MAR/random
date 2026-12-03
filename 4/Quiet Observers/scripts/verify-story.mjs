import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({viewport:{width:1280,height:800}});const errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.goto(process.env.PREVIEW_URL||'http://127.0.0.1:5175');await page.waitForFunction(()=>!!window.__meadow);
const stats=()=>page.evaluate(()=>window.__meadow.stats);
assert.equal(await page.locator('#dialogue').count(),0);assert.equal(await page.locator('#sky-poem').isVisible(),false);
await page.keyboard.down('ArrowLeft');await page.waitForTimeout(250);await page.keyboard.up('ArrowLeft');assert.ok((await stats()).robots[0].position[0]<2.7);
await page.locator('#approach').click();await page.waitForFunction(()=>window.__meadow.stats.encounter.phase==='holding',null,{timeout:120000});
assert.equal((await stats()).hands.visible,true);assert.ok((await stats()).hands.gap<.4);
await page.locator('#motion').click();await page.waitForTimeout(150);const held=await stats();await page.waitForTimeout(250);assert.deepEqual((await stats()).robots,held.robots);await page.screenshot({path:'.qa/holding-hands.png'});await page.locator('#motion').click();
await page.waitForFunction(()=>window.__meadow.stats.encounter.phase==='writing',null,{timeout:60000});assert.equal(await page.locator('#sky-poem').isVisible(),true);assert.ok((await stats()).hands.gap<.4);
await page.waitForFunction(()=>window.__meadow.stats.poemLetters>12);await page.locator('#motion').click();await page.waitForTimeout(100);const letters=(await stats()).poemLetters;await page.waitForTimeout(400);assert.equal((await stats()).poemLetters,letters);await page.locator('#motion').click();
await page.waitForFunction(()=>window.__meadow.stats.encounter.phase==='watching',null,{timeout:120000});assert.equal(await page.locator('#closing').isVisible(),false);
assert.deepEqual(await page.locator('.sky-line').allTextContents(),['The Moon','saw us dancing','that night.','it was','only us and the...','moon, watching']);
assert.equal(await page.evaluate(()=>document.fonts.check('italic 300 28px "Cormorant Garamond"')),true);
await page.screenshot({path:'.qa/sky-poem-desktop.png'});
await page.waitForFunction(()=>window.__meadow.stats.encounter.phase==='ended',null,{timeout:30000});await page.setViewportSize({width:390,height:844});await page.waitForTimeout(500);await page.screenshot({path:'.qa/sky-poem-mobile.png'});
assert.equal(await page.locator('#sky-poem').evaluate(e=>e.scrollWidth<=innerWidth-e.getBoundingClientRect().left),true);
await page.locator('#restart').click();assert.equal((await stats()).fade,'out');await page.waitForFunction(()=>window.__meadow.stats.encounter.phase==='exploring',null,{timeout:30000});assert.equal(await page.locator('#sky-poem').isVisible(),false);assert.equal((await stats()).hands.visible,false);
assert.deepEqual(errors,[]);console.log('PASS: walking, silent meeting, joined hands through recline, automatic sky writing, pause/resume, exact poem, local font, quote delay, mobile and replay.');
}finally{await browser.close();}
