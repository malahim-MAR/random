import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import './style.css';
import { createEncounter } from './encounter.js';
import { nightAtmosphere, nightFragment } from './night.js';

const world = document.querySelector('#world');
const loading = document.querySelector('#loading');
const controls = document.querySelector('#controls');
const motion = document.querySelector('#motion');
const quality = document.querySelector('#quality');
const full = document.querySelector('#fullscreen');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = false;
let sceneTime = 0;
let renderer, composer, grass, grassGeometry, skyMaterial;
let hideTimer, noticeTimer;
let qualityMode = 'auto';
let autoLow = innerWidth < 700 || (navigator.hardwareConcurrency || 8) < 5;
let frames = 0, elapsed = 0, adapted = false;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#18243e', 0.013);
const moonDirection = new THREE.Vector3(.28,.027,-1).normalize();
const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 300);
camera.position.set(0, 4.1, 10);

// A seeded landscape keeps the composition identical across sessions and quality modes.
let seed = 761;
function random() { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; }

function box(parent, size, position, material, radius = 0.05) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(...size, 3, radius), material);
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}
function cylinder(parent, radius, length, position, material, axis = 'x') {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 24), material);
  if (axis === 'x') mesh.rotation.z = Math.PI / 2;
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

function makeRobot(isSmall) {
  const robot = new THREE.Group();
  const legs = [];
  robot.name = isSmall ? 'Distant observer' : 'Foreground observer';
  const blue = new THREE.MeshPhysicalMaterial({ color: '#244b83', metalness: 0.82, roughness: 0.27, clearcoat: 0.65, clearcoatRoughness: 0.24 });
  const grainData = new Uint8Array(128 * 128);
  for(let i=0;i<grainData.length;i++) grainData[i]=155+Math.floor(random()*95);
  const metalGrain = new THREE.DataTexture(grainData,128,128,THREE.RedFormat);
  metalGrain.wrapS=metalGrain.wrapT=THREE.RepeatWrapping;
  metalGrain.repeat.set(3,3);metalGrain.needsUpdate=true;
  blue.roughness=.36;blue.roughnessMap=metalGrain;blue.bumpMap=metalGrain;blue.bumpScale=.009;
  const inset = new THREE.MeshStandardMaterial({ color: '#244b83', metalness: 0.75, roughness: 0.33, bumpMap:metalGrain,bumpScale:.008 });
  const dark = new THREE.MeshStandardMaterial({ color: '#07081b', metalness: 0.74, roughness: 0.27 });
  const trim = new THREE.MeshStandardMaterial({ color: '#131d81', metalness: 0.85, roughness: 0.3 });
  const pink = new THREE.MeshStandardMaterial({ color: '#536c91', metalness: 0.8, roughness: 0.3 });
  const steel = new THREE.MeshStandardMaterial({ color: '#222537', metalness: 0.92, roughness: 0.3 });
  const head = new THREE.Group();
  head.position.y = 2.65;
  robot.add(head);
  box(head, [2.9, 2.12, 1.65], [0, 0, 0], blue, 0.19);
  if (!isSmall) {head.scale.set(.89,.91,1);head.position.y=2.71;}
  // Recessed side panel and seams catch the pink grazing light.
  box(head, [0.025, 1.62, 1.17], [-1.455, 0.03, 0], trim, 0.03);
  box(head, [0.031, 1.51, 1.07], [-1.472, 0.06, 0], blue, 0.035);
  box(head, [0.037, 0.016, 1.26], [-1.473, -0.56, 0], dark, 0.003);
  box(head, [2.6, 0.016, 0.014], [0, -0.46, 0.827], trim, 0.003);
  if (isSmall) {
    box(head, [2.35, 1.7, 0.045], [0, 0.04, 0.828], dark, 0.07);
    box(head, [2.22, 1.55, 0.047], [0, 0.04, 0.856], inset, 0.05);
    for (const x of [-0.49, 0.49]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.265, 28, 20), new THREE.MeshPhysicalMaterial({ color: '#010207', roughness: 0.3, metalness: 0, clearcoat: 0.25, envMapIntensity: 0.15 }));
      eye.position.set(x, 0.21, 0.905);
      eye.scale.z = 0.28;
      head.add(eye);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), new THREE.MeshBasicMaterial({ color: '#d5b4d8' }));
      glint.position.set(x - 0.07, 0.29, 0.98);
      head.add(glint);
    }
    for (let i = 0; i < 4; i++) box(head, [0.04, 0.07, 0.42], [-1.485, 0.47 - i * 0.14, 0.1], dark, 0.01);
  } else {
    box(head, [0.51, 0.46, 0.024], [-0.22, -0.47, 0.837], pink, 0.022);
    box(head, [0.47, 0.42, 0.03], [-0.22, -0.47, 0.856], dark, 0.018);
    box(head, [0.27, 0.34, 0.024], [0.75, -0.47, 0.837], pink, 0.017);
    box(head, [0.23, 0.3, 0.03], [0.75, -0.47, 0.856], dark, 0.012);
  }
  box(robot, [0.83, 0.39, 0.73], [0, 1.45, 0], pink, 0.045);
  box(robot, [1.93, 0.54, 1.13], [0, 1.05, 0], dark, 0.16);
  box(robot, [1.44, 0.17, 0.89], [0, 0.76, 0], trim, 0.05);
  for (const side of [-1, 1]) {
    for (const z of [-0.36, 0.4]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 1.09, 1.04, z);
      robot.add(pivot);
      const firstPart = robot.children.length;
      cylinder(robot, 0.24, 0.44, [side * 1.09, 1.04, z], dark);
      cylinder(robot, 0.225, 0.12, [side * 1.34, 1.04, z], blue);
      cylinder(robot, 0.15, 0.025, [side * 1.415, 1.04, z], pink);
      cylinder(robot, 0.055, 0.03, [side * 1.435, 1.04, z], steel);
      const leg = box(robot, [0.22, 0.79, 0.19], [side * 1.47, 0.56, z + 0.08], blue, 0.04);
      leg.rotation.z = side * 0.23;
      leg.rotation.x = -0.12;
      box(robot, [0.34, 0.15, 0.4], [side * 1.55, 0.17, z + 0.18], trim, 0.04);
      robot.updateMatrixWorld(true);
      for (const part of robot.children.slice(firstPart)) pivot.attach(part);
      legs.push(pivot);
    }
  }
  if (isSmall) {
    robot.position.set(-7.8, 0.1, -36);
    robot.rotation.y = 0.4;
    robot.scale.setScalar(1.02);
  } else {
    robot.position.set(2.7, 0, 0);
    robot.rotation.y = 0.3;
    for(const part of robot.children) if(part!==head) part.position.y+=.3;
  }
  robot.userData.legs = legs;
  robot.userData.baseY = robot.position.y;
  scene.add(robot);
  return robot;
}

function makeSky() {
  skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uMoonDirection: { value: moonDirection }, uMoonRadius: { value: .016 } },
    vertexShader: `varying vec3 vWorld; void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: nightFragment
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(230, 32, 16), skyMaterial);
  sky.position.copy(camera.position);
  sky.frustumCulled = false;
  scene.add(sky);
}

function makeGrass() {
  const base = new THREE.BufferGeometry();
  const vertices = [], uv = [], indices = [];
  const segments = 5;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const width = (1 - Math.pow(t, 1.7)) * 0.5;
    vertices.push(-width, t, 0, width, t, 0);
    uv.push(0, t, 1, t);
    if (i < segments) { const n = i * 2; indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
  }
  base.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  base.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  base.setIndex(indices);
  grassGeometry = new THREE.InstancedBufferGeometry().copy(base);
  const count = 240000;
  const offsets = new Float32Array(count * 3);
  const shapes = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    // Mix a near field with a broad distant field, avoiding a visible tiling grid.
    const near = i % 4 !== 0;
    const x = (random() - 0.5) * (near ? 44 : 200);
    const z = near ? 9 - random() * 54 : -28 - Math.pow(random(), 1.7) * 650;
    offsets.set([x, -0.05, z], i * 3);
    const h = 0.69 + Math.pow(random(), 0.65) * 0.81;
    shapes.set([h, 0.018 + random() * 0.022, random() * Math.PI, random()], i * 4);
  }
  grassGeometry.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
  grassGeometry.setAttribute('aShape', new THREE.InstancedBufferAttribute(shapes, 4));
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uRest: { value: new THREE.Vector3() }, uTime: { value: 0 }, uWind: { value: 1 }, uPlayer: { value: new THREE.Vector2(2.7, 0) }, uMoonDirection: { value: moonDirection } },
    vertexShader: `attribute vec3 aOffset;attribute vec4 aShape;uniform float uTime;uniform float uWind;uniform vec3 uRest;
      varying float vHeight;varying float vShade;varying float vDistance;varying vec3 vWorld;
      void main(){float t=position.y;float angle=aShape.z;
        vec3 p=vec3(position.x*aShape.y*cos(angle),t*aShape.x,position.x*aShape.y*sin(angle));
        float wave=sin(aOffset.x*.17+aOffset.z*.12-uTime*.32)*.55+sin(aOffset.x*.31-aOffset.z*.19+uTime*.23+aShape.w*3.)*.28+sin(uTime*.51+aShape.w*6.283)*.17;
        float bend=t*t; p.x+=bend*(.13*sin(aShape.w*25.)+wave*.047*uWind);p.z+=bend*(.16*sin(aShape.w*17.)+wave*.023*uWind);
        p.y*=1.-.92*uRest.z*(1.-smoothstep(3.,6.,length(aOffset.xz-uRest.xy)));p+=aOffset;vWorld=p;vHeight=t;vShade=aShape.w;vec4 view=modelViewMatrix*vec4(p,1.);vDistance=-view.z;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader: `${nightAtmosphere} uniform vec2 uPlayer; varying float vHeight;varying float vShade;varying float vDistance;varying vec3 vWorld;
      void main(){vec3 root=vec3(.004,.009,.019);vec3 tip=mix(vec3(.026,.065,.10),vec3(.12,.18,.24),vShade);
        vec3 c=mix(root,tip,pow(vHeight,.72));
        float warm=.5+.5*exp(-pow((vWorld.x-12.)/20.,2.));
        c+=vec3(.065,.10,.15)*pow(vHeight,2.)*warm;
        float patches=.86+.14*sin(vWorld.x*.65+sin(vWorld.z*.38));c*=patches;
        float nearShadow=1.-.55*exp(-dot((vWorld.xz-uPlayer)/vec2(2.1,1.7),(vWorld.xz-uPlayer)/vec2(2.1,1.7)));
        c*=mix(nearShadow,1.,vHeight*.65);
        float fog=1.-exp(-pow(vDistance*.012,2.));c=mix(c,nightHaze(normalize(vWorld-cameraPosition)),fog);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  grass = new THREE.Mesh(grassGeometry, material);
  grass.name = 'GPU wind meadow';
  grass.frustumCulled = false;
  scene.add(grass);
  base.dispose();
  const groundMaterial = new THREE.ShaderMaterial({
    uniforms: { uMoonDirection: { value: moonDirection } },
    vertexShader: `varying float vDistance;varying vec3 vWorld;void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;vec4 v=modelViewMatrix*vec4(position,1.);vDistance=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `${nightAtmosphere} varying float vDistance;varying vec3 vWorld;void main(){float f=1.-exp(-pow(vDistance*.012,2.));vec3 c=mix(vec3(.008,.017,.03),nightHaze(normalize(vWorld-cameraPosition)),f);gl_FragColor=vec4(c,1.);}`
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(20000, 20000), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  scene.add(ground);
}

function makeLighting() {
  scene.add(new THREE.HemisphereLight('#9caedb', '#071322', .85));
  const blueLight = new THREE.DirectionalLight('#8eaaff', 1.8);
  blueLight.position.set(4, 6, 8);
  scene.add(blueLight);
  const pinkLight = new THREE.DirectionalLight('#9ca8de', 2.2);
  pinkLight.position.set(-8, 5, -1);
  scene.add(pinkLight);
  const rim = new THREE.DirectionalLight('#dceaff', 4.5);
  rim.position.set(12, 5, -20);
  scene.add(rim);
  // Procedural studio-like environment gives the metal broad, soft reflections.
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#131f36');
  const panel = (color, position, scale) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    p.position.set(...position);p.scale.set(...scale);p.lookAt(0,0,0);envScene.add(p);
  };
  panel('#7485bf', [-5, 3, 0], [5, 7, 1]);
  panel('#314fff', [4, 2, 6], [7, 5, 1]);
  panel('#c4dcff', [3, 7, -5], [9, 4, 1]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(envScene, 0.15);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.9;
  pmrem.dispose();
  envScene.traverse(o => {o.geometry?.dispose();o.material?.dispose();});
}

function makePost() {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new OutputPass());
  // Static film grain and restrained vignette echo the reference's photographic texture.
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null }, resolution: { value: new THREE.Vector2(innerWidth, innerHeight) } },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 resolution;varying vec2 vUv;
      void main(){vec2 px=vec2(.6)/resolution;vec3 c=texture2D(tDiffuse,vUv).rgb*.5;
        c+=(texture2D(tDiffuse,vUv+vec2(px.x,0.)).rgb+texture2D(tDiffuse,vUv-vec2(px.x,0.)).rgb+texture2D(tDiffuse,vUv+vec2(0.,px.y)).rgb+texture2D(tDiffuse,vUv-vec2(0.,px.y)).rgb)*.125;
        float grain=fract(sin(dot(floor(vUv*resolution),vec2(12.9898,78.233)))*43758.5453)-.5;
        float v=dot((vUv-.5)*vec2(1.,.85),(vUv-.5)*vec2(1.,.85));c*=1.-v*.25;c+=grain*.024;
        gl_FragColor=vec4(c,1.);}`
  }));
}

function resize() {
  camera.aspect = innerWidth / innerHeight;
  // Preserve the horizon and generous portrait framing as the camera follows.
  camera.fov = camera.aspect < 1 ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(24)) / camera.aspect)) : 48;
  const downAngle = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.16);
  camera.lookAt(camera.position.x, camera.position.y - Math.tan(downAngle) * 24, camera.position.z - 24);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  moonDirection.copy(new THREE.Vector3(camera.aspect < 1 ? .57 : .46, camera.aspect < 1 ? .72 : .56,.5).unproject(camera).sub(camera.position).normalize());
  skyMaterial.uniforms.uMoonRadius.value=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)) * (camera.aspect < 1 ? .075 : .14);
  const low = qualityMode === 'low' || (qualityMode === 'auto' && autoLow);
  const dpr = Math.min(devicePixelRatio, low ? 1 : 1.65);
  renderer.setPixelRatio(dpr);
  renderer.setSize(innerWidth, innerHeight);
  composer.setPixelRatio(dpr);
  composer.setSize(innerWidth, innerHeight);
  composer.passes.at(-1).uniforms.resolution.value.set(innerWidth * dpr, innerHeight * dpr);
  grassGeometry.instanceCount = low ? 110000 : 240000;
}

function setMotion() {
  motion.setAttribute('aria-pressed', String(paused));
  motion.setAttribute('aria-label', paused ? 'Resume night' : 'Pause night');
  motion.title = paused ? 'Resume night (Space)' : 'Pause night (Space)';
  motion.innerHTML = paused ? '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7 4 9 6-9 6Z"/></svg>' : '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 5v10M13 5v10"/></svg>';
}
function revealControls() {
  controls.classList.add('visible');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => controls.classList.remove('visible'), 2400);
}
function notice(message) {
  const el = document.querySelector('#notice');el.textContent=message;el.classList.add('visible');
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.classList.remove('visible'),2400);
}
async function toggleFullscreen() {
  try { if(document.fullscreenElement) await document.exitFullscreen();else await world.requestFullscreen(); }
  catch { notice('Fullscreen is unavailable in this browser'); }
}
motion.addEventListener('click', () => {paused=!paused;setMotion();revealControls();});
quality.addEventListener('change', () => {qualityMode=quality.value;resize();revealControls();});
full.addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', () => full.setAttribute('aria-label', document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen'));
document.addEventListener('pointermove', revealControls);
document.addEventListener('pointerdown', revealControls);
document.addEventListener('keydown', e => {
  if (e.target.matches('button,select,input')) return;
  if(e.code==='Space'){e.preventDefault();paused=!paused;setMotion();revealControls();}
  if(e.key.toLowerCase()==='f') toggleFullscreen();
  if(e.key==='Escape') controls.classList.remove('visible');
});
// Reduced motion suppresses ambient animation without blocking the story.
document.querySelector('#retry').addEventListener('click', ()=>location.reload());

function fail(error) {
  console.error(error);
  loading.classList.add('ready');
  document.querySelector('#error').hidden=false;
  controls.style.display='none';
}

try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.info.autoReset=false;
  world.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Real-time 3D meadow');
  renderer.domElement.addEventListener('webglcontextlost', e=>{e.preventDefault();fail(new Error('WebGL context lost'));});
  makeSky();makeLighting();makeGrass();
  const robots = [makeRobot(false), makeRobot(true)];
  makePost();resize();setMotion();
  const encounter = createEncounter(robots, camera, reducedMotion);
  window.addEventListener('resize',resize);
  let last=performance.now();
  renderer.setAnimationLoop(now=>{
    const delta=Math.min((now-last)/1000,.05);last=now;
    if(document.hidden) return;
    encounter.update(paused ? 0 : delta);
    grass.material.uniforms.uPlayer.value.set(robots[0].position.x, robots[0].position.z);
    const story = encounter.state;
    const resting = ['settling','watching','ended'].includes(story.phase);
    grass.material.uniforms.uRest.value.set((robots[0].position.x+robots[1].position.x)/2,(robots[0].position.z+robots[1].position.z)/2,resting ? (story.phase==='settling' ? Math.min(story.elapsed/3.5,1) : 1) : 0);
    if(!paused && !reducedMotion.matches) sceneTime+=delta;
    grass.material.uniforms.uTime.value=sceneTime;
    renderer.info.reset();composer.render();
    if(!adapted && qualityMode==='auto') {
      elapsed+=delta;frames++;
      if(frames>=150){if(elapsed/frames>1/38){autoLow=true;resize();}adapted=true;}
    }
    if(!loading.classList.contains('ready')) {loading.classList.add('ready');setTimeout(()=>loading.remove(),900);}
  });
  // Read-only diagnostics for rendering and encounter verification.
  window.__meadow = {
    get stats(){return { encounter:encounter.state,blades:grassGeometry.instanceCount,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,paused,time:sceneTime,quality:qualityMode,robots:robots.map(r=>({position:r.position.toArray(),rotation:r.rotation.toArray().slice(0,3)})) };},
    projectRobots(){return robots.map(r=>new THREE.Vector3(0,2.65,0).applyMatrix4(r.matrixWorld).project(camera).toArray());}
  };
} catch(error) {fail(error);}
