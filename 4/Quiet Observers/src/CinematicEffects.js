import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export class CinematicEffects {
  constructor(renderer,scene,camera,grass) {
    this.composer=new EffectComposer(renderer);this.composer.addPass(new RenderPass(scene,camera));
    this.bokeh=new BokehPass(scene,camera,{focus:20,aperture:.0008,maxblur:.006});
    // Hide the shader meadow during the depth-only pass; the ground plane provides
    // a stable depth surface while robots retain accurate depth and sharp focus.
    const renderBokeh=this.bokeh.render.bind(this.bokeh);
    this.bokeh.render=(...args)=>{const visible=grass.visible;grass.visible=false;try{renderBokeh(...args);}finally{grass.visible=visible;}};
    this.composer.addPass(this.bokeh);
    this.bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.22,.55,.82);this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.grade=new ShaderPass({uniforms:{tDiffuse:{value:null},resolution:{value:new THREE.Vector2()},moonScreen:{value:new THREE.Vector2()},flare:{value:0}},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 resolution;uniform vec2 moonScreen;uniform float flare;varying vec2 vUv;
void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,.93);c=c*vec3(.97,1.,1.025)+vec3(.008,.010,.016)*(1.-clamp(l,0.,1.));
vec2 q=(vUv-.5)*vec2(1.,.82);c*=1.-dot(q,q)*.46;
vec2 streak=vUv-moonScreen;streak.y*=10.;c+=vec3(.16,.15,.12)*exp(-length(streak)*28.)*flare;
float grain=fract(sin(dot(floor(vUv*resolution),vec2(12.9898,78.233)))*43758.5453)-.5;c+=grain*.009;gl_FragColor=vec4(c,1.);}`});
    this.composer.addPass(this.grade);this.low=false;this.amount=0;
  }
  resize(width,height,dpr,low){this.low=low;this.composer.setPixelRatio(dpr);this.composer.setSize(width,height);this.grade.uniforms.resolution.value.set(width*dpr,height*dpr);this.bloom.enabled=!low;if(low)this.bokeh.enabled=false;}
  update(dt,story,director,camera,moonDirection){
    const target=['joining','holding'].includes(story.phase)?1:0;this.amount=THREE.MathUtils.damp(this.amount,target,2.5,dt);
    this.bokeh.enabled=!this.low&&this.amount>.005;this.bokeh.uniforms.aperture.value=.0008*this.amount;this.bokeh.uniforms.focus.value=director.focus;
    const p=camera.position.clone().addScaledVector(moonDirection,180).project(camera);
    this.grade.uniforms.moonScreen.value.set(p.x*.5+.5,p.y*.5+.5);
    this.grade.uniforms.flare.value=!this.low&&p.z<1&&Math.abs(p.x)<1&&Math.abs(p.y)<1 ? 1 : 0;
  }
  get state(){return {dof:this.bokeh.enabled,bloom:this.bloom.enabled,low:this.low};}
}
