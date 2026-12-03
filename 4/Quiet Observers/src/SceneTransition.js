// Fade timing uses the same paused simulation clock as the story.
export class SceneTransition {
  constructor(reset){this.element=document.querySelector('#scene-fade');this.reset=reset;this.phase='in';this.elapsed=0;this.duration=2.5;this.render();}
  replay(){if(this.phase==='out')return;this.phase='out';this.elapsed=0;this.render();}
  update(dt){if(this.phase==='idle'||!dt)return;this.elapsed+=dt;if(this.elapsed>=this.duration){if(this.phase==='out'){this.reset();this.phase='in';this.elapsed=0;}else{this.phase='idle';this.elapsed=this.duration;}}this.render();}
  render(){const t=Math.min(this.elapsed/this.duration,1);this.opacity=this.phase==='out'?t:this.phase==='in'?1-t:0;this.element.style.opacity=String(this.opacity);this.element.style.pointerEvents=this.phase==='out'?'auto':'none';}
  get gain(){return this.phase==='out'?1-this.elapsed/this.duration:1;}
  get replaying(){return this.phase==='out';}
}
