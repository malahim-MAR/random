# Quiet Observers

A full-screen real-time Three.js recreation of the supplied pink meadow reference, now with a low golden sun, layered procedural sunset clouds, orange horizon haze, and warm metal rim lighting matching the supplied sunset reference. Walk the foreground robot with the arrow keys to meet a distant observer. A short philosophical conversation begins when you get close; use Enter or Continue to advance. The other observer then walks into the sunset while your robot watches. Choose Walk again to replay. Touch devices also have directional buttons. The grass moves with gentle GPU wind.

## Run locally

```sh
npm install
npm run dev
```

On Windows PowerShell with script execution disabled, use `npm.cmd` instead of `npm`.

```sh
npm run build
npm run preview
```

Move the pointer or tap to reveal unobtrusive controls. Space pauses the breeze; F toggles fullscreen. Quality can be set to Auto, High, or Low. Reduced-motion preferences pause the breeze on startup. Rendering pauses in background tabs, and Auto lowers grass density and pixel ratio on slower devices.

The camera follows your robot while preserving the horizon, with wider framing on portrait screens. No image is used as the rendered landscape. The sky, metal reflections, robots, and 240,000 grass blades are procedural. Grass renders in one instanced draw call with five blade segments and deterministic variation. The low setting uses 110,000 blades.

The supplied text brief ends at “Lower sky: glowing”; the visible image informs the remaining atmospheric choices.

## Verify the encounter

With the dev server running on port 5174, run `node scripts/verify-encounter.mjs`. This checks keyboard walking, proximity dialogue, departure, replay, and browser errors.
