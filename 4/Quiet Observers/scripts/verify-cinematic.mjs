import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
// Original test tone exercises the music plumbing; it is not a replacement track.
const rate=22050, frames=rate*3,wav=Buffer.alloc(44+frames*2);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(frames*2,40);for(let i=0;i<frames;i++)wav.writeInt16LE(Math.round(Math.sin(i/rate*2*Math.PI*220)*1200),44+i*2);
try{
const page=await browser.newPage({viewport:{width:1280,height:800}});const errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.route('**/audio/music.json',r=>r.fulfill({json:{src:'/test-music.wav'}}));await page.route('**/test-music.wav',r=>r.fulfill({contentType:'audio/wav',body:wav}));
await page.emulateMedia({reducedMotion:'reduce'});
await page.goto(process.env.PREVIEW_URL||'http://127.0.0.1:5175');await page.waitForFunction(()=>!!window.__meadow);
const stats=()=>page.evaluate(()=>window.__meadow.stats);
assert.equal((await stats()).audio.initialized,false);
await page.locator('#quality').selectOption('high');await page.locator('#approach').click();await page.waitForFunction(()=>window.__meadow.stats.audio.music==='ready');
await page.waitForFunction(()=>window.__meadow.stats.encounter.phase==='holding',null,{timeout:120000});
await page.locator('#motion').click();await page.waitForFunction(()=>window.__meadow.stats.audio.context==='suspended');
assert.equal((await stats()).audio.arrival,1);assert.ok((await stats()).audio.steps>0);assert.equal((await stats()).effects.dof,true);assert.equal((await stats()).effects.bloom,true);
const frozen=(await stats()).camera.position;await page.waitForTimeout(200);assert.deepEqual((await stats()).camera.position,frozen);
await page.locator('#mute').click();assert.equal((await stats()).audio.muted,true);await page.locator('#mute').click();await page.locator('#volume').fill('0.35');assert.equal((await stats()).audio.volume,.35);
await page.locator('#quality').selectOption('low');assert.equal((await stats()).effects.dof,false);assert.equal((await stats()).effects.bloom,false);
await page.locator('#motion').click();await page.waitForFunction(()=>window.__meadow.stats.audio.context==='running');
await page.waitForFunction(()=>window.__meadow.stats.encounter.phase==='writing',null,{timeout:60000});
assert.equal((await stats()).encounter.restAmount,1);assert.ok((await stats()).hands.gap<.4);assert.equal((await stats()).camera.transitionComplete,true);
assert.deepEqual(await page.locator('.sky-line').allTextContents(),['The Moon','saw us dancing','that night.','it was','only us and the...','moon, watching']);
const stable=(await stats()).camera.position;await page.waitForTimeout(300);assert.deepEqual((await stats()).camera.position,stable);assert.equal((await stats()).audio.layeredAmbience,false);
await page.waitForFunction(()=>window.__meadow.stats.audio.duck<.35);assert.equal((await stats()).audio.recline,2);
await page.waitForFunction(()=>window.__meadow.stats.encounter.phase==='ended',null,{timeout:120000});assert.equal((await stats()).audio.quote,1);
await page.locator('#restart').click();await page.waitForFunction(()=>window.__meadow.stats.fade==='in',null,{timeout:30000});assert.equal((await stats()).encounter.phase,'exploring');assert.ok((await stats()).audio.fade<.1);
assert.equal((await stats()).audio.error,null);assert.deepEqual(errors,[]);console.log('PASS: gesture audio, music fixture, world cues, mute/volume, pause, quality, reduced-motion sky poem, camera holds, ducking and replay.');
}finally{await browser.close();}
