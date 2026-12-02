import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
try {
const page=await browser.newPage({viewport:{width:1440,height:900}}); const errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.goto('http://127.0.0.1:5175');await page.waitForFunction(()=>window.__meadow?.stats.time>.1);
await page.locator('#loading').waitFor({state:'detached'});
await page.screenshot({path:'.qa/moon-desktop.png'});
await page.locator('#dance').click();assert.equal(await page.evaluate(()=>window.__meadow.stats.encounter.phase),'still');
await page.locator('#dance').click();assert.equal(await page.evaluate(()=>window.__meadow.stats.encounter.phase),'dancing');
await page.locator('#dance').blur();await page.keyboard.press('Space');const frozen=await page.evaluate(()=>window.__meadow.stats);await page.waitForTimeout(300);assert.deepEqual(await page.evaluate(()=>window.__meadow.stats.robots),frozen.robots);
await page.locator('#quality').selectOption('low');assert.equal(await page.evaluate(()=>window.__meadow.stats.blades),110000);
await page.setViewportSize({width:390,height:844});await page.waitForTimeout(500);await page.screenshot({path:'.qa/moon-mobile.png'});
assert.equal(await page.locator('#poem').evaluate(e=>e.getBoundingClientRect().right<=innerWidth),true);
await page.emulateMedia({reducedMotion:'reduce'});await page.reload();await page.waitForFunction(()=>!!window.__meadow);assert.equal(await page.evaluate(()=>window.__meadow.stats.paused),true);assert.equal(await page.evaluate(()=>window.__meadow.stats.encounter.phase),'still');
assert.deepEqual(errors,[]);console.log('PASS: render, dance toggle, full motion pause, quality, mobile layout, reduced motion, no browser errors');
}finally{await browser.close();}
