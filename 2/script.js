/* ALL SCROLL TIMING — distances are multiples of viewport height; timeline points are normalized. */
const CONFIG = Object.freeze({
  scroll: { hero: .65, approach: 3.4, window: 1.3, entrance: .8, character: 1.05, scrub: 1.1,
    passageIn: [0, .31, .64], passageOut: [.25, .57, .93], fade: .075,
    windowGlow: .12, windowGold: .63, entranceFade: .1, characterReveal: .12, characterHold: .75, windowWhisper: .35, windowWhisperFade: .2, glowFade: .6, entranceReveal: .45, portraitReveal: .42, nameReveal: .35, bioReveal: .3, bioStagger: .04, mobileFade: .65,
    mobileStart: 'top 82%', mobileEnd: 'top 35%', endStart: 'top 85%', endFinish: 'top top' },
  motion: { castleZoom: 3.2, windowZoom: 1.6, parallax: 13, clouds: 28, lenisDuration: 1.25 },
  intro: { letter: .045, fade: .65, secondLine: 1.9, hold: 1.4, dissolve: 1.1 },
  assets: ['castle', 'window', 'hall', 'rowan', 'lyra', 'corvin', 'sable']
});

(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const loader = $('#loader');
  const story = $('#story');
  const hasGSAP = Boolean(window.gsap && window.ScrollTrigger);
  let lenis, intro, introDone = false, assetsReady = false, skipRequested = false, introRun = 0;
  let motionContext;
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  document.body.classList.add('is-loading');
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  /* Decode every scene before revealing it. Failed resources resolve safely and are reported. */
  const imagesReady = Promise.all(CONFIG.assets.map(name => new Promise(resolve => {
    const image = new Image();
    image.onload = async () => { try { await image.decode(); } catch {} resolve({name, ok:true}); };
    image.onerror = () => resolve({name, ok:false});
    image.src = `assets/${name}.png`;
  }).then(result => {
    loaded++;
    $('#load-progress').style.transform = `scaleX(${loaded / CONFIG.assets.length})`;
    $('#load-status').textContent = `Gathering the mist · ${Math.round(loaded / CONFIG.assets.length * 100)}%`;
    return result;
  })));
  let loaded = 0;

  function releaseLoader() {
    loader.hidden = true;
    document.body.classList.remove('is-loading');
    story.inert = false;
    $('.site-header').inert = false;
    $('.chapter-rail').inert = false;
    lenis?.start();
    if(hasGSAP) ScrollTrigger.refresh();
    $('#hero-title').setAttribute('tabindex','-1');
    $('#hero-title').focus({preventScroll:true});
  }

  async function finishIntro(run) {
    await imagesReady;
    if (run !== introRun || introDone) return;
    introDone = true;
    if(hasGSAP && !reduced.matches) {
      gsap.timeline({onComplete:releaseLoader})
        .to('.loader-copy', {opacity:0, y:-20, scale:1.04, duration:CONFIG.intro.dissolve}, 0)
        .to('.loader-fog', {opacity:.9, scale:1.3, duration:CONFIG.intro.dissolve}, 0)
        .to(loader, {opacity:0, duration:CONFIG.intro.fade}, CONFIG.intro.dissolve * .65);
    } else releaseLoader();
  }

  async function playIntro() {
    const run = ++introRun;
    introDone = false; skipRequested = false;
    loader.hidden = false; loader.style.opacity = '1';
    document.body.classList.add('is-loading');
    story.inert = true; $('.site-header').inert = true; $('.chapter-rail').inert = true;
    lenis?.stop(); intro?.kill();
    $$('.loader-copy p').forEach(p => {
      p.replaceChildren();
      p.setAttribute('aria-label', p.dataset.line);
      for (const letter of p.dataset.line) {
        const span = document.createElement('span'); span.className = 'letter'; span.textContent = letter; span.setAttribute('aria-hidden', 'true'); p.append(span);
      }
    });
    if(hasGSAP && !reduced.matches) {
      gsap.set('.loader-copy', {opacity:1,y:0,scale:1});
      gsap.set('.loader-fog', {opacity:.25,scale:1});
      gsap.set('.letter',{opacity:0,y:5});
      intro = gsap.timeline({onComplete:() => finishIntro(run)});
      $$('.loader-copy p').forEach((p,i) => {
        intro.to(p.children, {opacity:1,y:0,duration:CONFIG.intro.fade,stagger:CONFIG.intro.letter}, i * CONFIG.intro.secondLine);
        // Sparse randomized opacity and transform flicker; no filter/layout animation.
        [...p.children].filter(() => Math.random() < .2).forEach((letter,j) => {
          intro.to(letter,{opacity:.3,x:1,duration:.055,repeat:3,yoyo:true},i*CONFIG.intro.secondLine+.9+j*.09);
        });
      });
      intro.to({}, {duration:CONFIG.intro.hold});
    } else {
      await sleep(reduced.matches ? 900 : 2200);
      finishIntro(run);
    }
  }
  $('#skip-intro').addEventListener('click', () => {
    if(skipRequested) return;
    skipRequested = true; intro?.kill();
    $('#load-status').textContent = assetsReady ? 'Entering the valley' : 'Finishing the scenery…';
    finishIntro(introRun);
  });

  /* Scroll engine: native scrolling stays available if either CDN is unreachable. */
  function buildMotion() {
    if (!hasGSAP) { document.body.classList.add('static-story'); return; }
    gsap.registerPlugin(ScrollTrigger);
    motionContext = gsap.matchMedia();
    motionContext.add({desktop:'(min-width: 761px)', mobile:'(max-width: 760px)', reduce:'(prefers-reduced-motion: reduce)'}, context => {
      const {desktop,reduce} = context.conditions;
      document.body.classList.toggle('static-story', !desktop || reduce);
      if(reduce) return;
      let cleanupLenis = () => {};
      if(window.Lenis) {
        lenis = new Lenis({duration:CONFIG.motion.lenisDuration, smoothWheel:true});
        lenis.on('scroll',ScrollTrigger.update);
        const tick = t => lenis?.raf(t*1000);
        gsap.ticker.add(tick);
        cleanupLenis = () => { gsap.ticker.remove(tick); lenis?.destroy(); lenis = undefined; };
        if(!loader.hidden) lenis.stop();
      }
      if(!desktop) {
        $$('.passage,.entrance-copy,.character-copy').forEach(el => gsap.from(el,{opacity:0,duration:CONFIG.scroll.mobileFade,scrollTrigger:{trigger:el,start:CONFIG.scroll.mobileStart,toggleActions:'play none none reverse'}}));
        gsap.from('.window-glow',{opacity:0,scrollTrigger:{trigger:'.window',start:CONFIG.scroll.mobileStart,end:CONFIG.scroll.mobileEnd,scrub:true}});
        return cleanupLenis;
      }
      const pin = (trigger, distance) => ({trigger,start:'top top',end:()=>`+=${innerHeight*distance}`,pin:true,scrub:CONFIG.scroll.scrub,invalidateOnRefresh:true});
      gsap.timeline({scrollTrigger:pin('#hero',CONFIG.scroll.hero)})
        .to('.hero-copy,.hero-bottom',{opacity:0,y:-35,duration:1})
        .to('.hero-world',{scale:1.08,duration:1},0);
      gsap.set('.passage',{display:'block',opacity:0});
      const approach = gsap.timeline({scrollTrigger:pin('#approach',CONFIG.scroll.approach)});
      approach.to('.approach-image',{scale:CONFIG.motion.castleZoom,duration:1,ease:'none'},0);
      $$('.passage').forEach((el,i)=> {
        approach.fromTo(el,{opacity:0,y:20},{opacity:1,y:0,duration:CONFIG.scroll.fade},CONFIG.scroll.passageIn[i]);
        approach.to(el,{opacity:0,y:-15,duration:CONFIG.scroll.fade},CONFIG.scroll.passageOut[i]);
      });
      gsap.timeline({scrollTrigger:pin('#window',CONFIG.scroll.window)})
        .to('.window-image',{scale:CONFIG.motion.windowZoom,duration:1,ease:'none'},0)
        .to('.window-glow',{opacity:.85,duration:CONFIG.scroll.glowFade},CONFIG.scroll.windowGlow)
        .to('.window-whisper',{opacity:0,duration:CONFIG.scroll.windowWhisperFade},CONFIG.scroll.windowWhisper)
        .to('.gold-curtain',{opacity:1,duration:1-CONFIG.scroll.windowGold},CONFIG.scroll.windowGold);
      gsap.timeline({scrollTrigger:pin('#entrance',CONFIG.scroll.entrance)})
        .from('.entrance-copy',{opacity:0,y:25,duration:CONFIG.scroll.entranceReveal},CONFIG.scroll.entranceFade)
        .from('.hall-image',{opacity:.2,scale:1.08,duration:1},0);
      $$('.character').forEach(el => {
        gsap.timeline({scrollTrigger:pin(el,CONFIG.scroll.character)})
          .from(el.querySelector('.portrait'),{opacity:0,scale:.96,duration:CONFIG.scroll.portraitReveal},0)
          .from(el.querySelector('h2'),{opacity:0,x:-45,duration:CONFIG.scroll.nameReveal},CONFIG.scroll.characterReveal)
          .from(el.querySelectorAll('.character-copy p,.character-symbol'),{opacity:0,y:15,stagger:CONFIG.scroll.bioStagger,duration:CONFIG.scroll.bioReveal},CONFIG.scroll.characterReveal)
          .to({}, {duration:1-CONFIG.scroll.characterHold},CONFIG.scroll.characterHold);
      });
      gsap.to('.end-dark',{opacity:1,ease:'none',scrollTrigger:{trigger:'#ending',start:CONFIG.scroll.endStart,end:CONFIG.scroll.endFinish,scrub:true}});
      const shiftCastle = gsap.quickTo('.castle-image','x',{duration:.9});
      const shiftClouds = gsap.quickTo('.clouds','x',{duration:1.3});
      const shiftFog = gsap.quickTo('.hero-fog','x',{duration:1.6});
      const move = e => {const x=e.clientX/innerWidth-.5;shiftCastle(x*CONFIG.motion.parallax);shiftClouds(-x*CONFIG.motion.clouds);shiftFog(-x*20);};
      $('#hero').addEventListener('pointermove',move);
      return () => { $('#hero').removeEventListener('pointermove',move); cleanupLenis(); };
    });
  }

  /* Accessible navigation and progress, independent of the animation library. */
  $$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
    const target=$(a.getAttribute('href')); if(!target)return; e.preventDefault();
    if(lenis) lenis.scrollTo(target); else target.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
  }));
  const chapterIDs=['hero','approach','entrance','characters','ending'];
  const railLinks=$$('.chapter-rail a');
  let progressFrame=0;
  function updateProgress(){
    progressFrame=0;
    const max=document.documentElement.scrollHeight-innerHeight;
    $('.journey-progress').style.transform=`scaleX(${max?scrollY/max:0})`;
    let active=0;
    chapterIDs.forEach((id,i)=>{if($('#'+id).getBoundingClientRect().top<innerHeight*.55)active=i;});
    railLinks.forEach((a,i)=>{a.classList.toggle('active',i===active);if(i===active)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');});
  }
  addEventListener('scroll',()=>{if(!progressFrame)progressFrame=requestAnimationFrame(updateProgress);},{passive:true});
  $('#replay').addEventListener('click',()=>{
    lenis?.scrollTo(0,{immediate:true,force:true});window.scrollTo(0,0);
    if(hasGSAP)ScrollTrigger.update();
    playIntro();
  });

  /* Opt-in Web Audio ambience; no external audio file, no autoplay. */
  let audio, master, soundOn=false;
  $('#intro-sound').addEventListener('click',()=>$('#sound-toggle').click());
  $('#sound-toggle').addEventListener('click',async()=>{
    try {
      if(!audio){
        audio=new (window.AudioContext||window.webkitAudioContext)();master=audio.createGain();master.gain.value=0;master.connect(audio.destination);
        [55,82.41,110.16].forEach((frequency,i)=>{const osc=audio.createOscillator(),gain=audio.createGain();osc.type='sine';osc.frequency.value=frequency;gain.gain.value=.12/(i+1);osc.connect(gain);gain.connect(master);osc.start();});
        const buffer=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate);const data=buffer.getChannelData(0);let last=0;for(let i=0;i<data.length;i++){last=(last+Math.random()*.04-.02)/1.02;data[i]=last;}
        const wind=audio.createBufferSource(),filter=audio.createBiquadFilter();wind.buffer=buffer;wind.loop=true;filter.type='lowpass';filter.frequency.value=420;wind.connect(filter);filter.connect(master);wind.start();
      }
      await audio.resume();soundOn=!soundOn;master.gain.setTargetAtTime(soundOn?.38:0,audio.currentTime,.4);
      $('#intro-sound').setAttribute('aria-pressed',String(soundOn));$('#intro-sound').textContent=soundOn?'Sound on':'Sound off';
      $('#sound-toggle').setAttribute('aria-pressed',String(soundOn));$('#sound-label').textContent=soundOn?'Sound on':'Sound off';
    }catch{$('#sound-label').textContent='Audio unavailable';}
  });
  document.addEventListener('visibilitychange',()=>{if(audio){if(document.hidden)audio.suspend();else if(soundOn)audio.resume();}});
  reduced.addEventListener('change',()=>{if(reduced.matches && !loader.hidden){intro?.kill();finishIntro(introRun);}});
  buildMotion();
  imagesReady.then(results=>{assetsReady=true;const missing=results.filter(r=>!r.ok);if(missing.length)console.warn('Scene images unavailable:',missing.map(r=>r.name));});
  playIntro();
})();

