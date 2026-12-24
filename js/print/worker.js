// The slow half of every picture, off the main thread. js/code-art.js runs two or three of these side by side.
'use strict';
importScripts(...['press', 'parts', 'plants', 'things'].map(f => f + '.js' + self.location.search));
self.onmessage = ({ data: msg }) => {
  try {
    const P = self.InkPress, scene = msg.sprite ? P.sprite(msg.sprite) : P.thing(msg.scene);
    if (msg.expose) {
      const { smap, far, ...plate } = P.exposePlate({ ...msg, scene, types: [] }), all = [...Object.values(plate), ...(smap ? [smap, far.hi, far.lo] : [])];
      self.postMessage({ id: msg.id, plate, smap, far }, all.map(a => a.buffer));
    } else {
      const { W, H, pixels, moves } = P.renderStillPixels({ ...msg, scene });
      self.postMessage({ id: msg.id, W, H, pixels, moves }, [pixels.buffer]);
    }
  } catch (e) { self.postMessage({ id: msg.id, error: String(e && e.message || e) }); }
};
