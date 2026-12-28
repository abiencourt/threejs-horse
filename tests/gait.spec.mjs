import { test, expect } from "@playwright/test";
import { Vector3 } from "three";
import { gaits, radius, stepPose } from "../src/horse.js";

for (const gait of ["walk", "trot"]) {
  test(gait + " plants each hoof on the trail and swings forward", async ({}, info) => {
    test.skip(info.project.name !== "desktop", "Pure geometry, independent of screen size");
    const axis = new Vector3(0, 1, 0);
    for (const side of [-1, 1])
      for (const front of [true, false]) {
        const leg = { front, side, c: new Vector3(front ? 0.79 : -0.89, 0.19, side * 0.265) };
        let previous,
          forward = 0,
          slip = 0;
        for (let i = 0; i <= 200; i++) {
          const cycle = i / 200;
          const { foot, lift } = stepPose(leg, cycle, gait);
          const point = foot
            .clone()
            .add(new Vector3(0, 0, radius))
            .applyAxisAngle(axis, (cycle * gaits[gait].stride) / radius);
          if (previous) {
            if (!previous.lift && !lift) slip += point.distanceTo(previous.point);
            if (lift) forward += foot.x - previous.foot.x;
          }
          previous = { point, foot, lift };
        }
        expect(slip).toBeLessThan(1e-8);
        expect(forward).toBeGreaterThan(0.7);
      }
  });
}
