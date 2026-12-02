# The Moon · Quiet Observers

A moonlit Three.js meadow with an interactive story. Walk with the arrow keys or touch controls, or choose “Walk to her”. When the observers meet, they alternate the six lines of The Moon. Use Continue or Enter for each line. After the poem they lie face-up together in the grass. Five seconds later a closing quote appears. “Live this night again” replays the story.

## Run

Use `npm install`, then `npm run dev`. Use `npm run build` for a production build. On Windows, use `npm.cmd` if needed.

Space pauses the entire scene; F toggles fullscreen. Pointer movement reveals rendering controls. Reduced motion disables wind and walking bob and snaps the reclining transition, while keeping the story playable.

## Verify

With the dev server on port 5175, run `node scripts/verify-story.mjs` for walking, alternating lines, reclining, quote timing, replay, mobile layout, reduced motion, and browser errors. Screenshots are saved in `.qa`.
