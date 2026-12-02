import * as THREE from 'three';

const poem = ['The Moon', 'saw us dancing', 'that night.', 'it was', 'only us and the...', 'moon, watching'];

export function createEncounter([player, other], camera, reducedMotion) {
  const hint = document.querySelector('#journey-hint');
  const dialogue = document.querySelector('#dialogue');
  const next = document.querySelector('#dialogue-next');
  const approach = document.querySelector('#approach');
  const closing = document.querySelector('#closing');
  const pad = document.querySelector('#walk-pad');
  const keys = new Set();
  let phase = 'exploring', line = 0, gait = 0, elapsed = 0, autoWalk = false;
  const initialCamera = new THREE.Vector3(0, 4.1, 10);
  const meetingCamera = new THREE.Vector3();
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
  function showLine() {
    document.querySelector('#speaker').textContent = line % 2 === 0 ? 'You' : 'Her';
    document.querySelector('#dialogue-line').textContent = poem[line];
    next.innerHTML = line === poem.length - 1 ? 'Watch the moon together <span>Enter →</span>' : 'Continue <span>Enter →</span>';
  }
  function advance() {
    if (phase !== 'talking') return;
    if (++line < poem.length) return showLine();
    phase = 'settling'; elapsed = 0; meetingCamera.y = 7; dialogue.hidden = true; next.blur();
    hint.textContent = 'Nowhere else to be.';
    [player, other].forEach((robot, i) => {
      startPositions[i] = robot.position.clone();
      startRotations[i] = robot.quaternion.clone();
      // Their faces point in opposite local directions, so each reclines face-up.
      endRotations[i] = new THREE.Quaternion().setFromEuler(new THREE.Euler(i === 0 ? Math.PI / 2 : -Math.PI / 2, 0, i === 0 ? Math.PI : 0));
    });
  }
  function reset() {
    phase = 'exploring'; line = 0; elapsed = 0; gait = 0; autoWalk = false; keys.clear();
    player.position.set(2.7,0,0);player.rotation.set(0,.3,0);player.scale.setScalar(1);
    other.position.set(-7.8,.1,-36);other.rotation.set(0,.4,0);other.scale.setScalar(1.02);
    [player,other].forEach(r=>walk(r,false));
    camera.position.copy(initialCamera);
    dialogue.hidden = closing.hidden = true; approach.hidden = pad.hidden = false;
    document.querySelector('#journey').hidden = false;
    hint.textContent = 'Arrow keys to walk · Find her beneath the moon';
    // Recompute responsive camera framing and the moon after replay.
    window.dispatchEvent(new Event('resize'));
  }
  next.addEventListener('click', advance);
  approach.addEventListener('click', () => {autoWalk = true; approach.hidden = true; hint.textContent = 'Some nights begin with a few steps toward someone.';});
  document.querySelector('#restart').addEventListener('click', reset);
  document.addEventListener('keydown', e => {
    if (editable(e.target)) return;
    if (e.code.startsWith('Arrow')) {e.preventDefault();if(phase==='exploring'){autoWalk=false;keys.add(e.code);}}
    if (e.code==='Enter' && phase==='talking' && e.target!==next && !e.target.closest('button')) {e.preventDefault();if(!e.repeat)advance();}
  });
  document.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>keys.clear());
  document.addEventListener('visibilitychange',()=>keys.clear());
  pad.querySelectorAll('button').forEach(button=>{
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);if(phase==='exploring'){autoWalk=false;keys.add(button.dataset.key);}});
    for(const event of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(event,()=>keys.delete(button.dataset.key));
  });
  reset();
  return {
    get state(){return {phase,line,elapsed};},
    update(dt) {
      if(!dt)return;
      gait += dt*8;
      if(phase==='exploring') {
        if(autoWalk) direction.copy(other.position).sub(player.position).setY(0);
        else direction.set(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),0,Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp')));
        const moving = direction.lengthSq()>0;
        if(moving){
          const old=player.position.clone();direction.normalize();player.position.addScaledVector(direction,dt*5);
          player.position.x=THREE.MathUtils.clamp(player.position.x,-19,19);player.position.z=THREE.MathUtils.clamp(player.position.z,-42,4);
          camera.position.x+=player.position.x-old.x;camera.position.z+=player.position.z-old.z;
          face(player,direction.x,direction.z,dt);
        }
        walk(player,moving);
        if(Math.hypot(player.position.x-other.position.x,player.position.z-other.position.z)<5){
          phase='talking';keys.clear();autoWalk=false;walk(player,false);
          center.copy(player.position).add(other.position).multiplyScalar(.5);center.y=0;
          meetingCamera.set(center.x,5.2,center.z+14);
          dialogue.hidden=false;approach.hidden=pad.hidden=true;
          hint.textContent='A poem, between the two of you.';showLine();
        }
      }
      if(phase!=='exploring') {
        camera.position.lerp(meetingCamera,reducedMotion.matches ? 1 : 1-Math.exp(-dt*2));
      }
      if(phase==='talking') {
        face(player,other.position.x-player.position.x,other.position.z-player.position.z,dt);
        face(other,player.position.x-other.position.x,player.position.z-other.position.z,dt);
      }
      if(phase==='settling') {
        elapsed+=dt;const t=reducedMotion.matches ? 1 : Math.min(elapsed/3.5,1);const ease=t*t*(3-2*t);
        [player,other].forEach((robot,i)=>{
          const end=new THREE.Vector3(center.x+(i===0?-2:2),1.0,center.z);
          robot.position.lerpVectors(startPositions[i],end,ease);robot.quaternion.slerpQuaternions(startRotations[i],endRotations[i],ease);
        });
        if(t===1){phase='watching';elapsed=0;hint.textContent='Just you. Just her. Just the moon.';}
      } else if(phase==='watching') {
        elapsed+=dt;
        if(elapsed>=5){phase='ended';closing.hidden=false;document.querySelector('#journey').hidden=true;}
      }
    }
  };
}
