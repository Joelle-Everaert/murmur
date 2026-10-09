import assert from "node:assert/strict";
import test from "node:test";
import { groupWords } from "./words.ts";

function align(text: string) {
  const characters = [...text];
  return {
    characters,
    character_start_times_seconds: characters.map((_, i) => i),
    character_end_times_seconds: characters.map((_, i) => i + 1),
  };
}

test("groups characters into words with their first start and last end", () => {
  assert.deepEqual(groupWords(align("Hi there")), [
    { text: "Hi", start: 0, end: 2 },
    { text: "there", start: 3, end: 8 },
  ]);
});

test("skips repeated whitespace and keeps punctuation on its word", () => {
  assert.deepEqual(groupWords(align(" Go,  now!\n")), [
    { text: "Go,", start: 1, end: 4 },
    { text: "now!", start: 6, end: 10 },
  ]);
});

test("returns no words for empty text", () => {
  assert.deepEqual(groupWords(align("")), []);
});
