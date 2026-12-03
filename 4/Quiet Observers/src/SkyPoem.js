export const POEM=['The Moon','saw us dancing','that night.','it was','only us and the...','moon, watching'];
export const WRITING_DURATION=16;

export class SkyPoem {
  constructor(){
    this.element=document.querySelector('#sky-poem');
    this.lines=[...this.element.querySelectorAll('.sky-line')];
    this.total=POEM.reduce((n,line)=>n+line.length,0);
    this.count=0;
  }
  update(story,reducedMotion){
    const visible=['writing','watching','ended'].includes(story.phase);
    this.element.hidden=!visible;
    const progress=story.phase==='writing'?Math.min(story.elapsed/WRITING_DURATION,1):visible?1:0;
    const letters=reducedMotion?this.total:Math.floor(progress*this.total);
    this.count=visible?letters:0;
    let used=0;
    this.lines.forEach((line,i)=>{
      // Reveal whole glyphs progressively; accessible text stays complete and quiet.
      const n=Math.max(0,Math.min(POEM[i].length,letters-used));
      const text=POEM[i].slice(0,n);if(line.textContent!==text)line.textContent=text;
      used+=POEM[i].length;
    });
  }
}
