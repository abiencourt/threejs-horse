# Three.js experiments

Two AI-assisted procedural 3D scenes developed through ChatGPT prompts. The horse explores animation and foot placement; Cookie explores visual likeness from one reference photograph. Both are original scenes built with JavaScript and Three.js; neither is a quantitative benchmark.

## Experiences

| A ride through the meadow                                          | Cookie at Christmas                                                                  |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| ![Procedural horse on a mountain trail](site/horse-benchmark.webp) | ![Cookie rendered in a festive scene](src/cookie/poster.jpg)                         |
| Walk, trot, orbit the camera and change lighting.                  | Orbit, call Cookie for a silent head tilt and tail wag, and pause or reset the view. |
| [Horse source](src/horse.js)                                       | [Cookie source](src/cookie/main.js)                                                  |

The gallery and experiences are static builds with WebGL 2 support and still-image fallbacks. Cookie's source is based on one photograph, not a reconstruction of every angle. The horse uses stance and swing calculations, with [gait tests](tests/gait.spec.mjs) checking planted-hoof motion rather than biomechanical accuracy.

## Run locally

Node.js 22+ is required.

```sh
npm ci
npm run preview
```

Open <http://127.0.0.1:8000/threejs-experiments/> for the gallery. The individual experiences are at `horse/` and `cookie/`. The preview builds both scenes automatically.

## Verify and build

```sh
npx playwright install chromium --only-shell
npm run format:check
npm run build
npm test
```

The build produces `site/` with the gallery and both experiences. Cookie's page is self-contained and can also be opened offline. Desktop, mobile and narrow browser tests cover the gallery, controls and fallback behaviour. GitHub Actions validates pull requests and publishes the built directory from main.

Inspired by [Fireship's Horse Benchmark](https://www.youtube.com/watch?v=aPqG5OIbiJo). Personal experiments by [Adrien Biencourt](https://bncrt.com/), unaffiliated with Fireship or Nintendo. Three.js is distributed under its [MIT licence](site/three.txt).
