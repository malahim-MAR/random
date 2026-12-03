import * as THREE from 'three';

// A visible articulated arm and palm for each observer, solved in world space so
// the hands remain joined while both bodies recline.
export class HandHold {
  constructor(scene,robots){
    this.robots=robots;this.group=new THREE.Group();scene.add(this.group);
    const metal=new THREE.MeshStandardMaterial({color:'#6283af',metalness:.7,roughness:.34});
    const joint=new THREE.MeshStandardMaterial({color:'#b8ccdf',metalness:.65,roughness:.3});
    this.arms=robots.map(()=>{
      const segments=[0,1].map(()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.085,.105,1,12),metal);this.group.add(m);return m;});
      const elbow=new THREE.Mesh(new THREE.SphereGeometry(.14,12,8),joint);
      const palm=new THREE.Mesh(new THREE.SphereGeometry(.19,16,12),joint);palm.scale.set(1,.8,1);
      this.group.add(elbow,palm);return {segments,elbow,palm};
    });this.group.visible=false;this.up=new THREE.Vector3(0,1,0);
  }
  update(story){
    this.group.visible=story.phase!=='exploring';if(!this.group.visible)return;
    const center=this.robots[0].position.clone().add(this.robots[1].position).multiplyScalar(.5);
    const rest=story.restAmount;
    const grip=new THREE.Vector3(center.x,THREE.MathUtils.lerp(1.6,1.15,rest),center.z-1.3*rest);
    this.robots.forEach((robot,i)=>{
      robot.updateMatrixWorld(true);const side=i===0?1:-1;
      const shoulder=robot.localToWorld(new THREE.Vector3(0,1.35,0));shoulder.x+=side*.85;
      const home=shoulder.clone().add(new THREE.Vector3(side*.12,-.65,0));
      const hand=home.lerp(grip.clone().add(new THREE.Vector3(-side*.12,0,0)),story.hands);
      const elbow=shoulder.clone().lerp(hand,.5);elbow.y-=.24*(1-rest);
      const arm=this.arms[i];arm.elbow.position.copy(elbow);arm.palm.position.copy(hand);
      [[shoulder,elbow],[elbow,hand]].forEach(([a,b],j)=>{const mesh=arm.segments[j];const delta=b.clone().sub(a);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.scale.y=delta.length();mesh.quaternion.setFromUnitVectors(this.up,delta.normalize());});
    });
  }
  get state(){return {visible:this.group.visible,gap:this.arms[0].palm.position.distanceTo(this.arms[1].palm.position)};}
}
