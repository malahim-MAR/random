import * as THREE from 'three';

import { WRITING_DURATION } from './SkyPoem.js';

export function createEncounter([player, other], reducedMotion, canInteract = () => true) {
  const hint = document.querySelector('#journey-hint');
  const approach = document.querySelector('#approach');
  const closing = document.querySelector('#closing');
  const pad = document.querySelector('#walk-pad');
  const keys = new Set();
  let phase = 'exploring', hands = 0, restAmount = 0, gait = 0, elapsed = 0, autoWalk = false, moving = false;
  const center = new THREE.Vector3();
  const startPositions = [], startRotations = [], endRotations = [];
  const direction = new THREE.Vector3();
  const editable = target => target.closest('input,select,textarea,[contenteditable="true"]');

  function face(robot, dx, dz, dt) {
    const angle = Math.atan2(dx, dz) + (robot === player ? Math.PI : 0);
    const difference = Math.atan2(Math.sin(angle - robot.rotation.y), Math.cos(angle - robot.rotation.y));
    robot.rotation.y += difference * Math.min(1, dt * 8);
  }
  function walk(robot, moving) {
    robot.userData.legs.forEach((leg, i) => { leg.rotation.x = moving && !reducedMotion.matches ? Math.sin(gait + (i === 0 || i === 3 ? 0 : Math.PI)) * .38 : 0; });
    robot.position.y = robot.userData.baseY + (moving && !reducedMotion.matches ? Math.abs(Math.sin(gait)) * .055 : 0);
  }
  function capturePoses(){
    [player,other].forEach((robot,i)=>{startPositions[i]=robot.position.clone();startRotations[i]=robot.quaternion.clone();});
  }
  function recline(){
    phase='settling';elapsed=0;capturePoses();
    [player,other].forEach((robot,i)=>{endRotations[i]=new THREE.Quaternion().setFromEuler(new THREE.Euler(i===0?Math.PI/2:-Math.PI/2,0,i===0?Math.PI:0));});
    hint.textContent='Nowhere else to be.';
  }
  function reset() {
    phase = 'exploring'; hands = 0; restAmount = 0; elapsed = 0; gait = 0; autoWalk = false; keys.clear();
    player.position.set(2.7,0,0);player.rotation.set(0,.3,0);player.scale.setScalar(1);
    other.position.set(-7.8,.1,-36);other.rotation.set(0,.4,0);other.scale.setScalar(1.02);
    [player,other].forEach(r=>walk(r,false));
    moving = false;
    document.querySelector('#sky-poem').hidden = closing.hidden = true; approach.hidden = pad.hidden = false;
    document.querySelector('#journey').hidden = false;
    hint.textContent = 'Arrow keys to walk · Find her beneath the moon';

  }
  approach.addEventListener('click', () => {if(!canInteract())return;autoWalk = true; approach.hidden = true; hint.textContent = 'Some nights begin with a few steps toward someone.';});

  document.addEventListener('keydown', e => {
    if (editable(e.target) || !canInteract()) return;
    if (e.code.startsWith('Arrow')) {e.preventDefault();if(phase==='exploring'){autoWalk=false;keys.add(e.code);}}
  });
  document.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>keys.clear());
  document.addEventListener('visibilitychange',()=>keys.clear());
  pad.querySelectorAll('button').forEach(button=>{
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);if(phase==='exploring'&&canInteract()){autoWalk=false;keys.add(button.dataset.key);}});
    for(const event of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(event,()=>keys.delete(button.dataset.key));
  });
  reset();
  return {
    reset,
    get state(){return {phase,hands,restAmount,elapsed,gait,moving};},
    update(dt) {
      if(!dt)return;
      moving = false;
      if(phase==='exploring') {
        if(autoWalk) direction.copy(other.position).sub(player.position).setY(0);
        else direction.set(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),0,Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp')));
        moving = direction.lengthSq()>0;
        if(moving)gait += dt*8;
        if(moving){
          direction.normalize();player.position.addScaledVector(direction,dt*5);
          player.position.x=THREE.MathUtils.clamp(player.position.x,-19,19);player.position.z=THREE.MathUtils.clamp(player.position.z,-42,4);
          face(player,direction.x,direction.z,dt);
        }
        walk(player,moving);
        if(Math.hypot(player.position.x-other.position.x,player.position.z-other.position.z)<5){
          phase='joining';elapsed=0;keys.clear();autoWalk=false;walk(player,false);capturePoses();
          center.copy(player.position).add(other.position).multiplyScalar(.5);center.y=0;
          moving=false;
          approach.hidden=pad.hidden=true;
          hint.textContent='A little closer. A hand to hold.';
        }
      }
      if(phase==='joining'){
        elapsed+=dt;const t=reducedMotion.matches?1:Math.min(elapsed/3,1);const ease=t*t*(3-2*t);
        [player,other].forEach((robot,i)=>{
          robot.position.lerpVectors(startPositions[i],new THREE.Vector3(center.x+(i===0?-1.9:1.9),robot.userData.baseY,center.z),ease);
          const rotation=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,-Math.PI/2,0));
          robot.quaternion.slerpQuaternions(startRotations[i],rotation,ease);
        });
        hands=ease;
        if(t===1){phase='holding';elapsed=0;}
      }else if(phase==='holding'){
        elapsed+=dt;if(elapsed>=4)recline();
      }else if(phase==='settling'){
        elapsed+=dt;const t=reducedMotion.matches?1:Math.min(elapsed/3.5,1);const ease=t*t*(3-2*t);restAmount=ease;
        [player,other].forEach((robot,i)=>{
          robot.position.lerpVectors(startPositions[i],new THREE.Vector3(center.x+(i===0?-1.9:1.9),1,center.z),ease);
          robot.quaternion.slerpQuaternions(startRotations[i],endRotations[i],ease);
        });
        if(t===1){phase='sky-ready';elapsed=0;document.querySelector('#journey').hidden=true;}
      }else if(phase==='sky-ready'){
        // Let the crane settle before the first written word.
        elapsed+=dt;if(elapsed>=2.5){phase='writing';elapsed=0;}
      }else if(phase==='writing'){
        elapsed+=dt;if(elapsed>=WRITING_DURATION){phase='watching';elapsed=0;}
      }else if(phase==='watching'){
        elapsed+=dt;if(elapsed>=5){phase='ended';closing.hidden=false;}
      }
    }
  };
}
