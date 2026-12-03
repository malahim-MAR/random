import * as THREE from 'three';

// Original synthesized sounds: no remote samples or copyrighted recordings.
function makeBuffer(context,seconds,sample) {
  const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*seconds),context.sampleRate);
  const out=buffer.getChannelData(0);let noise=0;
  for(let i=0;i<out.length;i++){const t=i/context.sampleRate;noise=.87*noise+.13*(Math.random()*2-1);out[i]=sample(t,noise,seconds);}
  return buffer;
}
const envelope=(t,d)=>Math.min(t/.015,1)*Math.pow(Math.max(0,1-t/d),2);

export class AudioManager {
  constructor(camera,robots,reducedMotion) {
    this.camera=camera;this.robots=robots;this.reducedMotion=reducedMotion;
    this.unlocked=false;this.paused=false;this.low=false;this.muted=false;this.volume=.65;this.phase='exploring';this.lastStep=0;this.counts={steps:0,arrival:0,recline:0,quote:0};
    this.fade=0;this.duck=1;this.musicStatus='unconfigured';this.musicBytes=null;this.error=null;
    this.musicReady=this.preload();
    const unlock=()=>this.unlock();
    document.addEventListener('pointerdown',unlock);document.addEventListener('keydown',unlock);
    document.addEventListener('click',e=>{if(e.target.closest('button'))this.cue('ui');});
    this.muteButton=document.querySelector('#mute');this.slider=document.querySelector('#volume');
    this.muteButton.addEventListener('click',()=>{this.muted=!this.muted;this.syncControls();});
    this.slider.addEventListener('input',()=>{this.volume=Number(this.slider.value);this.muted=this.volume===0;this.syncControls();});
    this.syncControls();
  }
  async preload(){
    try {
      const config=await fetch('/audio/music.json').then(r=>{if(!r.ok)throw Error('Music configuration unavailable');return r.json();});
      if(!config.src)return;
      this.musicStatus='loading';
      const response=await fetch(config.src);if(!response.ok)throw Error('Music file unavailable');
      this.musicBytes=await response.arrayBuffer();this.musicStatus='preloaded';
      if(this.listener)await this.decodeMusic();
    } catch(e){this.musicStatus='unavailable';this.error=e.message;}
  }
  async decodeMusic(){
    if(!this.musicBytes||this.decoding)return;this.decoding=true;
    try {
      const source=await this.listener.context.decodeAudioData(this.musicBytes.slice(0));
      // Crossfade the recording's tail into its head to avoid a hard loop seam.
      const overlap=Math.min(Math.floor(source.sampleRate*.15),Math.floor(source.length/8));
      const loop=this.listener.context.createBuffer(source.numberOfChannels,source.length-overlap,source.sampleRate);
      for(let c=0;c<source.numberOfChannels;c++){
        const input=source.getChannelData(c),output=loop.getChannelData(c);output.set(input.subarray(overlap));
        for(let i=0;i<overlap;i++){const t=i/overlap;const at=output.length-overlap+i;output[at]=input[source.length-overlap+i]*(1-t)+input[i]*t;}
      }
      this.music=new THREE.Audio(this.listener);this.music.setBuffer(loop).setLoop(true).setVolume(0);
      this.musicStatus='ready';if(this.unlocked&&!this.paused)this.music.play();
    }catch(e){this.musicStatus='unavailable';this.error=e.message;}
  }
  async unlock(){
    if(this.initializing||this.unlocked)return;this.initializing=true;
    try {
      // Construct AudioContext only inside a user gesture.
      if(!this.listener){
        this.listener=new THREE.AudioListener();this.camera.add(this.listener);
        const ctx=this.listener.context;
        this.buffers={
          step:makeBuffer(ctx,.18,(t,n,d)=>envelope(t,d)*(n*.5+Math.sin(2*Math.PI*78*t)*.10)),
          ui:makeBuffer(ctx,.07,(t,n,d)=>Math.sin(2*Math.PI*720*t)*envelope(t,d)*.075),
          arrival:makeBuffer(ctx,1.6,(t,n,d)=>(Math.sin(2*Math.PI*523.25*t)+.5*Math.sin(2*Math.PI*784.9*t))*envelope(t,d)*.12),
          recline:makeBuffer(ctx,1.25,(t,n,d)=>(n*.45+Math.sin(2*Math.PI*(115*t-15*t*t))*.055)*Math.sin(Math.PI*t/d)**2),
          quote:makeBuffer(ctx,2,(t,n,d)=>[1046.5,1318.5,1568].reduce((v,f,i)=>v+(t>i*.15?Math.sin(2*Math.PI*f*(t-i*.15))*envelope(t-i*.15,d):0),0)*.035),
          wind:makeBuffer(ctx,12,(t,n,d)=>n*.07*Math.sin(Math.PI*t/d)**2),
          crickets:makeBuffer(ctx,12,(t)=>Math.sin(2*Math.PI*3400*t)*Math.max(0,Math.sin(2*Math.PI*.5*t))**12*(.5+.5*Math.sin(2*Math.PI*18*t))*.022)
        };
        this.wind=new THREE.Audio(this.listener).setBuffer(this.buffers.wind).setLoop(true).setVolume(.7);
        this.crickets=new THREE.Audio(this.listener).setBuffer(this.buffers.crickets).setLoop(true).setVolume(.7);
        this.ui=new THREE.Audio(this.listener).setBuffer(this.buffers.ui).setVolume(.7);
        this.shimmer=new THREE.Audio(this.listener).setBuffer(this.buffers.quote).setVolume(.7);
        this.feet=[-1,1].map(side=>{const sound=this.positional(this.robots[0],this.buffers.step);sound.position.set(side, .15,0);return sound;});
        this.arrival=this.positional(this.robots[1],this.buffers.arrival);
        this.reclines=this.robots.map(r=>this.positional(r,this.buffers.recline));
        await this.decodeMusic();
      }
      if(!this.paused)await this.listener.context.resume();
      this.unlocked=true;
      this.wind.play();this.crickets.play();if(this.music&&!this.music.isPlaying)this.music.play();this.syncControls();
    }catch(e){this.error=e.message;}
    finally{this.initializing=false;}
  }
  positional(robot,buffer){const sound=new THREE.PositionalAudio(this.listener);sound.setBuffer(buffer).setRefDistance(12).setRolloffFactor(.65).setVolume(.7);robot.add(sound);return sound;}
  cue(name){if(!this.unlocked||this.paused)return;const sound=name==='ui'?this.ui:name==='quote'?this.shimmer:this.arrival;if(sound.isPlaying)sound.stop();sound.play();}
  setPaused(paused){
    if(this.paused===paused)return;this.paused=paused;
    if(this.listener&&this.unlocked){const action=paused?this.listener.context.suspend():this.listener.context.resume();action.catch(e=>{this.error=e.message;});}
  }
  syncControls(){
    this.muteButton.textContent=this.muted?'Sound off':'Sound on';this.muteButton.setAttribute('aria-label',this.muted?'Unmute audio':'Mute audio');this.muteButton.setAttribute('aria-pressed',String(this.muted));
    this.slider.value=String(this.volume);
    if(this.listener)this.listener.gain.gain.setTargetAtTime(this.muted?0:this.volume,this.listener.context.currentTime,.025);
  }
  restart(){
    this.phase='exploring';this.lastStep=0;this.fade=0;
    if(this.music){this.music.stop();this.music.setVolume(0);this.music.play();}
    if(this.shimmer?.isPlaying)this.shimmer.stop();
  }
  update(dt,story,{low,replayGain=1}) {
    this.low=low;if(!dt||this.paused)return;
    if(story.phase!==this.phase){
      const previousPhase=this.phase;
      this.phase=story.phase;
      if(story.phase==='joining'||(story.phase==='holding'&&previousPhase==='exploring')){this.cue('arrival');this.counts.arrival++;}
      if(story.phase==='settling'&&this.unlocked){this.reclines.forEach((s,i)=>{if(s.isPlaying)s.stop();s.play(i*.16);});this.counts.recline+=2;}
      if(story.phase==='ended'){this.cue('quote');this.counts.quote++;}
    }
    const step=Math.floor(story.gait/Math.PI);
    if(story.moving&&step>this.lastStep&&this.unlocked){const sound=this.feet[step%2];if(sound.isPlaying)sound.stop();sound.play();this.counts.steps++;}
    this.lastStep=step;
    if(!this.unlocked)return;
    this.fade=Math.min(1,this.fade+dt/2.5);
    this.duck=THREE.MathUtils.damp(this.duck,story.phase==='writing'?.3:1,2,dt);
    const ctx=this.listener.context;
    const gain=(sound,value)=>sound?.gain.gain.setTargetAtTime(value,ctx.currentTime,.08);
    gain(this.music,.48*this.fade*this.duck*replayGain);
    gain(this.wind,.7*replayGain);
    gain(this.crickets,low||this.reducedMotion.matches?0:.7*replayGain);
  }
  get state(){return {initialized:!!this.listener,unlocked:this.unlocked,context:this.listener?.context.state??'locked',paused:this.paused,muted:this.muted,volume:this.volume,music:this.musicStatus,duck:this.duck,fade:this.fade,low:this.low,layeredAmbience:!this.low&&!this.reducedMotion.matches,error:this.error,...this.counts};}
}
