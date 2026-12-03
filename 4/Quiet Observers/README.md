# The Moon · Quiet Observers

A procedural Three.js/WebGL night meadow. Walk to her, move close and hold hands, lie down together, then watch the poem write itself into the sky. After the complete poem has stayed for five seconds, the closing quote and replay appear. There are no dialogue cards or Continue buttons. Arrow keys, touch controls, and “Walk to her” all remain available.

## Run and verify

- `npm install`, then `npm run dev -- --port 5175`.
- `npm run build` creates the production site in `dist`.
- With the server running, `npm test` runs story and cinematic/audio Playwright checks in Chrome. Set `PREVIEW_URL` for another server address. Screenshots are saved in `.qa`.
- Windows PowerShell can use `npm.cmd` if script execution is disabled.

## Camera and rendering

`src/CameraDirector.js` owns establishing, approach dolly, hand-holding two-shot, reclining, and aerial hold shots. Transitions and focus changes use 2.5-second cubic easing. The aerial transition settles before the sky poem begins. Idle breathing is very subtle. Reduced motion uses one stable wide composition and disables drift.

`src/CinematicEffects.js` owns RenderPass, hand-holding BokehPass, UnrealBloomPass, OutputPass, and a filmic grade/vignette/grain/lens-glow shader. Depth of field uses robot geometry and the ground surface; individual instanced grass blades are omitted from the depth prepass to avoid a second expensive grass render and incorrect override-material geometry. Low quality disables DOF, bloom and flare; it retains grading. The moon remains in world space. Stars twinkle slowly using the existing paused ambient clock.

`src/SceneTransition.js` fades in at startup and fades out for 2.5 seconds on replay, resets behind black, then fades in again. Its clock respects pause. `src/encounter.js` only manages story/robot state; it no longer controls the camera.

Grass still uses one GPU-instanced mesh (240,000 blades high / 110,000 low), with expanded coverage for the wider camera. Auto adapts density, pixel ratio and effects on slow devices.

## Audio

`src/AudioManager.js` creates Three.js AudioListener only on the first pointer/key interaction. Footsteps alternate between two PositionalAudio sources synchronized to the walking gait. Arrival and two reclining sounds are positional; UI and quote shimmer use non-positional Three.js Audio. All SFX and seamless night wind/cricket loops are originally synthesized locally; no downloaded SFX or external sound services are needed.

Mute and master volume are in the controls cluster. Pause suspends the AudioContext (including one-shots and music offsets), and resume continues it. Background tabs suspend audio too. Low quality and reduced motion suppress the extra cricket layer but retain wind and music. Music fades in over 2.5 seconds, ducks to 30% during the sky writing, restores afterward, and fades out with replay. A decoded-buffer loop uses a 150ms end/start crossfade.

### Requested music: file still required

The requested recording is **La petite fille de la mer by Vangelis**. No licensed audio file was supplied. The app ships with `public/audio/music.json` set to `src: null`, so it never makes a broken audio request or substitutes a different song. The official stream is at https://www.youtube.com/watch?v=TkGALUCgEw0; it is not downloaded or bundled.

To connect a recording you are permitted to use:

1. Place it at `public/audio/la-petite-fille-de-la-mer.mp3` (WAV/OGG also supported).
2. Change `public/audio/music.json` to `{"src":"/audio/la-petite-fille-de-la-mer.mp3","title":"La petite fille de la mer","artist":"Vangelis"}`.
3. Reload. Bytes preload before interaction; decoding/playback starts after the first gesture. Missing/invalid files fail silently to the ambient/SFX experience and expose status in read-only diagnostics.

The audio test injects an original generated test tone through Playwright routes to verify preloading, decoding, loop setup, fades, ducking, and pause without shipping a fake replacement recording.

## Controls and diagnostics

Space pauses/resumes, F toggles fullscreen. Pointer/touch interaction reveals controls, which are also keyboard focusable. Reduced motion stops wind, star twinkle, walking bob, and camera idle movement; reclining is immediate while the five-second quote delay is retained. All story interactions are locked while paused or replay is fading out.

`window.__meadow.stats` exposes read-only story, camera, audio, quality, effects, and transition diagnostics for testing. The full suite checks the silent meeting, visible hand contact through reclining, automatic writing and exact poem text, local font loading, quote delay, mobile layout, audio gesture gating, world cues, pause, mute/volume, low quality, reduced motion, replay and browser errors.

## Silent meeting and sky typography

`src/HandHold.js` adds articulated arms and visible palms. World-space arm targets keep both hands touching through the reclining transition. The pair hold hands for four seconds before lying down.

`src/SkyPoem.js` reveals the original six poem lines over 16 seconds using the same paused clock as the story. The scene holds for five seconds after writing completes. Reduced motion reveals the complete poem at once and keeps the reading time. Accessible poem text is provided once; individual typing updates are not announced character by character.

The sky uses a locally hosted Cormorant Garamond Light Italic font from Google Fonts. Its SIL Open Font License is included in `public/fonts/OFL.txt`. No runtime font service is needed. The poem stays visible when the closing quote and replay control appear below the scene.
