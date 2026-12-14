# Handover

- **Deploy:** Vercel team NUVIRA, project from this repo, production branch `main`, framework "Other",
  no build command, output directory `.`.
- **Change contacts:** edit `CONFIG` at the top of `script.js` and the footer links in `index.html`.
- **Change dishes:** the box tower buttons and the phone menu list are both in `index.html`.
- **3D:** `startCity()` in `script.js`. Camera poses per stop are in `POSES`; the rider route is the
  `CatmullRomCurve3` named `route`. `start()` must stay the last line of the file.
- **Rebuild the three.js bundle:** esbuild 0.28 on an entry that re-exports only the classes used,
  from three 0.187.0 `build/three.module.js` plus `RoundedBoxGeometry` and `BufferGeometryUtils`.
- **Check on a real phone:** the 3D city needs WebGL, which headless test browsers don't have.
