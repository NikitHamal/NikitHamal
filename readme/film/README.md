# film

`film-dark.svg` and `film-light.svg` are one 58-second animated SVG (SMIL only, no JavaScript in the picture) for the top of the profile README. The dot of the i in "Nikit" wakes up, borrows the apostrophe for a scarf, and fights its own shadow. Every hit makes the shadow bigger, until it stops fighting. `still-*.svg` are shown to people who ask for less motion.

`node film.js dark` and `node film.js light` draw both again, with nothing to install. `film.js` is the story and the timing, `engine.js` moves the figures, the scarf and the smoke. `glyphs.py` makes the letter shapes (`glyphs.json`) from Poppins.
