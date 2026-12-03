import * as THREE from 'three';
const ease = t => t < .5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;

export class CameraDirector {
  constructor(camera, robots, reducedMotion) {
    this.camera=camera;this.robots=robots;this.reducedMotion=reducedMotion;
    this.position=new THREE.Vector3();this.target=new THREE.Vector3();this.focus=20;
    this.fromPosition=new THREE.Vector3();this.fromTarget=new THREE.Vector3();
    this.stage='';this.key='';this.elapsed=0;this.duration=2.5;this.time=0;this.fov=52;
    this.reset();
  }
  shot(story) {
    const [a,b]=this.robots;
    const center=a.position.clone().add(b.position).multiplyScalar(.5);
    const distance=a.position.distanceTo(b.position);
    let stage=story.phase==='exploring' ? (distance>25?'establishing':'approach') : ['joining','holding'].includes(story.phase)?'together':story.phase==='settling'?'recline':'aerial';
    let position,target,fov;
    if(this.reducedMotion.matches) {
      // One stable wide composition covers the entire journey, with no idle drift.
      position=new THREE.Vector3(3,12,21);target=new THREE.Vector3(-3,2,-21);fov=58;
    } else if(stage==='establishing') {
      position=a.position.clone().add(new THREE.Vector3(6,7.5,18));target=a.position.clone().lerp(b.position,.32);target.y=3;fov=54;
    } else if(stage==='approach') {
      position=a.position.clone().add(new THREE.Vector3(8,5.5,12));target=center.clone();target.y=3.2;fov=49;
    } else if(stage==='together') {
      // Side-offset two-shot preserves the axis between the observers.
      position=center.clone().add(new THREE.Vector3(-8,5.8,16));
      target=center.clone();target.y=3.8;fov=48;
    } else if(stage==='recline') {
      position=center.clone().add(new THREE.Vector3(10,7.5,16));target=center.clone().add(new THREE.Vector3(0,2,-4));fov=53;
    } else {
      position=center.clone().add(new THREE.Vector3(9,13,26));target=center.clone().add(new THREE.Vector3(0,8,-17));fov=60;
    }
    return {stage,position,target,fov,key:stage+this.reducedMotion.matches};
  }
  reset() {
    const shot=this.shot({phase:'exploring',line:0});
    this.position.copy(shot.position);this.target.copy(shot.target);this.fov=shot.fov;
    this.key=shot.key;this.stage=shot.stage;this.elapsed=this.duration;this.time=0;this.apply();
  }
  apply() {
    this.camera.position.copy(this.position);
    if(!this.reducedMotion.matches) {
      this.camera.position.x+=Math.sin(this.time*.34)*.045;
      this.camera.position.y+=Math.sin(this.time*.51)*.025;
    }
    this.camera.lookAt(this.target);
    const aspect=this.camera.aspect;
    this.camera.fov=aspect<1 ? THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(this.fov/2))/aspect)) : this.fov;
    this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();
  }
  update(dt,story) {
    if(dt<=0)return;
    this.time+=dt;const shot=this.shot(story);
    if(shot.key!==this.key) {
      this.key=shot.key;this.stage=shot.stage;this.elapsed=0;
      this.fromPosition.copy(this.position);this.fromTarget.copy(this.target);this.fromFov=this.fov;this.fromFocus=this.focus;
    }
    this.elapsed=Math.min(this.duration,this.elapsed+dt);
    const t=ease(this.elapsed/this.duration);
    if(this.elapsed<this.duration) {
      this.position.lerpVectors(this.fromPosition,shot.position,t);this.target.lerpVectors(this.fromTarget,shot.target,t);
      this.fov=THREE.MathUtils.lerp(this.fromFov,shot.fov,t);
    } else {this.position.copy(shot.position);this.target.copy(shot.target);this.fov=shot.fov;}
    this.apply();
    const subject=this.robots[0];
    const point=subject.position.clone().add(new THREE.Vector3(0,2.65,0)).applyMatrix4(this.camera.matrixWorldInverse);
    const desired=Math.max(1,-point.z);
    this.focus=this.elapsed<this.duration ? THREE.MathUtils.lerp(this.fromFocus,desired,t) : desired;
  }
  get state(){return {stage:this.stage,transitionComplete:this.elapsed>=this.duration,transitionSeconds:this.duration,focus:this.focus,position:this.camera.position.toArray()};}
}
