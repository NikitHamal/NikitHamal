# The cards in the profile README

Everything under the film is drawn here, in the Labs design system: Poppins as outlines, tone cards, joined tiles, and pictures printed in dots.

- `cards.js` draws the intro, headings, work, AI models, essays and contact. `stack.js` draws the stack and the two who run across it, using the engine in `../film`.
- `src/` holds the ink press with its scenes, and the letters (`type.json`, made by `type.py` from the Poppins files).
- Every card comes as `name-light`, `name-dark`, and `name-s-…` for screens under 1012px. `stack-still-…` is for people who turned motion off.

Rebuild with `FONTS=<folder with poppins-300/400/500-latin.ttf> node cards.js` (needs `@napi-rs/canvas`).
