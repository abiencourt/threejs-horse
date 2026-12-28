# A ride through the meadow

[Launch the Three.js demo](https://abiencourt.github.io/threejs-horse/) · [Adrien Biencourt](https://abiencourt.github.io/)

![A procedural chestnut horse on a mountain trail](site/horse-benchmark.webp)

Choose Walk or Trot to follow the horse. Idle stops it on the trail. Drag to orbit, scroll or pinch to zoom, or use the camera buttons. Switch to dusk to see how the lighting changes.

Inspired by [Fireship's Horse Benchmark](https://www.youtube.com/watch?v=aPqG5OIbiJo), this AI-assisted experiment builds an original horse and landscape from geometry in JavaScript. It uses no downloaded horse model. The motion is illustrative, with no benchmark score or claim of biomechanical accuracy.

## How the walk works

The body moves around a circular trail. While a hoof is planted, its local position follows the inverse of that motion. During the swing it lifts and moves forward. Walking staggers all four feet, while trotting pairs diagonally opposite legs. The [gait tests](tests/gait.spec.mjs) measure slippage and forward travel across an entire stride.

## Run locally

Use Node.js 22 or newer and a browser with WebGL 2.

```sh
npm ci
npm run preview
```

Open <http://127.0.0.1:8000/threejs-horse/>. The preview builds the JavaScript bundle automatically. The image remains available when WebGL 2 is unavailable.

## Verify and deploy

```sh
npx playwright install chromium --only-shell
npm run format:check
npm test
```

The browser tests cover desktop, mobile and narrow layouts, camera controls, lighting and fallback states. Geometry tests only run once. GitHub Actions checks pull requests and publishes the built site directory from main. The Three.js MIT notice is included in [site/three.txt](site/three.txt).
