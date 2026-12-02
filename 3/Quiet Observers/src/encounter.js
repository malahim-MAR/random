import * as THREE from 'three';

const conversation = [
  ['You', 'Do you ever wonder why we keep walking?'],
  ['The other observer', 'Perhaps the world is how we learn to ask better questions.'],
  ['You', 'And if there is nothing waiting at the end?'],
  ['The other observer', 'There was this meadow. This light. Someone who stopped to listen.'],
  ['You', 'Will we meet again?'],
  ['The other observer', 'I do not know. But the next silence will be different because you were here.'],
  ['You', 'Then go slowly. There is still so much evening left.'],
];

export function createEncounter([player, other], camera, reducedMotion) {
  const hint = document.querySelector('#journey-hint');
  const dialogue = document.querySelector('#dialogue');
  const next = document.querySelector('#dialogue-next');
  const restart = document.querySelector('#restart');
  const pad = document.querySelector('#walk-pad');
  const keys = new Set();
  let phase = 'exploring', line = 0, gait = 0, departure = 0;
  const initialCamera = camera.position.clone();
  const initialRotation = camera.quaternion.clone();
  const meetingCamera = new THREE.Vector3();
  const meetingTarget = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const previous = new THREE.Vector3();
  const exitDirection = new THREE.Vector3(.32, 0, -1).normalize();
  const editable = target => target.closest('input,select,textarea,[contenteditable="true"]');

  function face(robot, dx, dz, dt) {
    // The foreground robot's face points toward local -Z; the other's toward +Z.
    const angle = Math.atan2(dx, dz) + (robot === player ? Math.PI : 0);
    const difference = Math.atan2(Math.sin(angle - robot.rotation.y), Math.cos(angle - robot.rotation.y));
    robot.rotation.y += difference * Math.min(1, dt * 8);
  }
  function walk(robot, moving) {
    robot.userData.legs.forEach((leg, i) => {
      leg.rotation.x = moving ? Math.sin(gait + (i === 0 || i === 3 ? 0 : Math.PI)) * .38 : 0;
    });
    robot.position.y = robot.userData.baseY + (moving && !reducedMotion.matches ? Math.abs(Math.sin(gait)) * .055 : 0);
  }
  function showLine() {
    document.querySelector('#speaker').textContent = conversation[line][0];
    document.querySelector('#dialogue-line').textContent = conversation[line][1];
    next.innerHTML = line === conversation.length - 1 ? 'Watch them go <span>Enter →</span>' : 'Continue <span>Enter →</span>';
  }
  function advance() {
    if (phase !== 'talking') return;
    if (++line < conversation.length) return showLine();
    phase = 'leaving';
    dialogue.hidden = true;
    next.blur();
    hint.textContent = 'Some meetings stay with us, even as footsteps fade.';
  }
  next.addEventListener('click', advance);
  document.addEventListener('keydown', e => {
    if (editable(e.target)) return;
    if (e.code.startsWith('Arrow')) {
      e.preventDefault();
      if (phase === 'exploring') keys.add(e.code);
    }
    if (e.code === 'Enter' && phase === 'talking' && e.target !== next) {
      e.preventDefault();
      if (!e.repeat) advance();
    }
  });
  document.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  document.addEventListener('visibilitychange', () => keys.clear());
  pad.querySelectorAll('button').forEach(button => {
    button.addEventListener('pointerdown', e => {
      e.preventDefault(); button.setPointerCapture(e.pointerId);
      if (phase === 'exploring') keys.add(button.dataset.key);
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(event, () => keys.delete(button.dataset.key));
  });
  restart.addEventListener('click', () => {
    phase = 'exploring'; line = 0; departure = 0; keys.clear();
    player.position.set(2.7, 0, 0); player.rotation.y = .3;
    other.position.set(-7.8, .1, -36); other.rotation.y = .4; other.visible = true;
    camera.position.copy(initialCamera);
    camera.quaternion.copy(initialRotation);
    restart.hidden = true; pad.hidden = false;
    hint.textContent = 'Arrow keys to walk · Find the other observer';
    restart.blur();
  });
  return {
    get state() { return { phase, line, departure }; },
    update(dt) {
      gait += dt * 8;
      let playerMoving = false;
      if (phase === 'exploring') {
        previous.copy(player.position);
        direction.set(Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')), 0, Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp')));
        if (direction.lengthSq()) {
          direction.normalize();
          player.position.addScaledVector(direction, dt * 5);
          player.position.x = THREE.MathUtils.clamp(player.position.x, -19, 19);
          player.position.z = THREE.MathUtils.clamp(player.position.z, -42, 4);
          playerMoving = true;
          face(player, direction.x, direction.z, dt);
          camera.position.x += player.position.x - previous.x;
          camera.position.z += player.position.z - previous.z;
        }
        if (Math.hypot(player.position.x - other.position.x, player.position.z - other.position.z) < 5) {
          phase = 'talking'; keys.clear(); playerMoving = false;
          meetingCamera.set(player.position.x + 12, 5.2, player.position.z + 9);
          meetingTarget.copy(player.position).add(other.position).multiplyScalar(.5);
          meetingTarget.y = 3.8;
          dialogue.hidden = false; pad.hidden = true;
          hint.textContent = 'A small meeting in a very large world';
          showLine();
        }
      }
      if (phase !== 'exploring') {
        camera.position.lerp(meetingCamera, 1 - Math.exp(-dt * 2));
        camera.lookAt(meetingTarget);
      }
      if (phase === 'talking') {
        face(player, other.position.x - player.position.x, other.position.z - player.position.z, dt);
        face(other, player.position.x - other.position.x, player.position.z - other.position.z, dt);
      }
      if (phase === 'leaving') {
        departure += dt;
        other.position.addScaledVector(exitDirection, dt * 2.4);
        face(other, exitDirection.x, exitDirection.z, dt);
        face(player, other.position.x - player.position.x, other.position.z - player.position.z, dt);
        if (departure > 25) {
          phase = 'ended';
          hint.textContent = 'For a moment, we shared the same horizon.';
          restart.hidden = false;
        }
      }
      // Keep the final departure moving until the observer disappears into the haze.
      if (phase === 'ended' && other.visible) {
        other.position.addScaledVector(exitDirection, dt * 2.4);
        if (other.position.z < -180) other.visible = false;
      }
      walk(player, playerMoving);
      walk(other, (phase === 'leaving' || phase === 'ended') && other.visible);
    }
  };
}
