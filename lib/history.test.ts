import assert from "node:assert/strict";
import test from "node:test";
import { PEAKS, measurePeaks } from "./history.ts";

test("scales the loudest slice to full height and silence to zero", () => {
  const samples = new Float32Array(PEAKS * 10);
  samples.fill(0.5, 0, 10);
  samples.fill(-0.25, 10, 20);
  const peaks = measurePeaks(samples);
  assert.equal(peaks.length, PEAKS);
  assert.equal(peaks[0], 1);
  assert.equal(peaks[1], 0.5);
  assert.equal(peaks[2], 0);
});

test("stays flat for a silent take", () => {
  assert.deepEqual(measurePeaks(new Float32Array(PEAKS * 4)), Array(PEAKS).fill(0));
});
