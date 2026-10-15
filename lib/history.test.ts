import assert from "node:assert/strict";
import test from "node:test";
import { BARS, measurePeaks } from "./history.ts";

test("scales the loudest slice to full height and silence to the floor", () => {
  const samples = new Float32Array(BARS * 10);
  samples.fill(0.5, 0, 10);
  samples.fill(-0.25, 10, 20);
  const peaks = measurePeaks(samples);
  assert.equal(peaks.length, BARS);
  assert.equal(peaks[0], 1);
  assert.equal(peaks[1], 0.14 + 0.86 * 0.5);
  assert.equal(peaks[2], 0.14);
});

test("keeps every bar at the floor for a silent take", () => {
  assert.deepEqual(measurePeaks(new Float32Array(BARS * 4)), Array(BARS).fill(0.14));
});
