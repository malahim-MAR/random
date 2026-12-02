# The Forbidden Valley

Open `index.html` in a modern browser, or serve this folder with `python -m http.server 8022`.

A buildless, single-page fantasy story. All project files and assets live in this folder. The desktop version pins each scene; mobile uses simpler fades and natural scrolling. Reduced motion removes zoom, parallax, pinning, and ambient animation. Sound is opt-in and synthesized locally with Web Audio.

## Tuning

All scroll distances, normalized transition points, and reveal timings live in `CONFIG.scroll` at the top of `script.js`. Distances are viewport-height multiples. `CONFIG.motion` controls zoom and pointer movement; `CONFIG.intro` controls the loader. HTML has numbered section comments.

## Artwork

The original uploaded castle was not available in the conversation or workspace. `assets/castle.png` is a generated replacement based on the supplied fallback prompt. Replace that file with the original to use it throughout the hero, approach, loader, and ending. Retune the approach image's transform origin if the castle position changes.

Seven images were created using the built-in image-generation tool. The user's window, hall, Rowan, Lyra, Corvin, and Sable prompts were used with the shared style suffix: “Cinematic painterly fantasy concept art, highly detailed, unified teal emerald misty green palette and warm golden light, atmospheric darkness. No text, no border.” The castle prompt adds a right-hand castle composition and negative space on the left. The same castle artwork is reused in the loader, zoom, and ending for visual continuity.

## Dependencies and fallback

GSAP 3.12.5 and ScrollTrigger are loaded from cdnjs. Lenis 1.3.11 uses jsDelivr because cdnjs has no Lenis library listing (its library API returned 404). Google Fonts provides Cormorant Garamond and Manrope; system serif/sans fallbacks are supplied. A network connection is required for these enhancements. If GSAP fails, all story passages remain readable with native scrolling. Images are locally stored and decoded before the intro closes. An unavailable image is reported in the console without trapping the user behind the loader.

## Verification

JavaScript syntax, local asset references, anchor targets, HTTP serving, and CDN URLs were checked. Browser visual/interaction QA could not run: the browser helper fails to start against the obsolete configured workspace path. Desktop, mobile, and reduced-motion behavior should receive a visual pass in a browser.
