import assert from "node:assert/strict";
import test from "node:test";
import { currentWord, groupWords } from "./words.ts";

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

test("finds the word being spoken, holding it through the gap after it", () => {
  const words = groupWords(align("Hi there"));
  assert.equal(currentWord(words, 0), 0);
  assert.equal(currentWord(words, 2.5), 0);
  assert.equal(currentWord(words, 3), 1);
  assert.equal(currentWord(words, 20), 1);
  assert.equal(currentWord(words, -1), -1);
  assert.equal(currentWord([], 1), -1);
});
