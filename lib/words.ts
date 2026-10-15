import { bisector } from "d3-array";

export type Alignment = {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
};

export type Word = { text: string; start: number; end: number };

export function groupWords({ characters, character_start_times_seconds: starts, character_end_times_seconds: ends }: Alignment) {
  const words: Word[] = [];
  let current: Word | null = null;
  characters.forEach((char, i) => {
    if (/\s/.test(char)) {
      current = null;
    } else if (current) {
      current.text += char;
      current.end = ends[i];
    } else {
      current = { text: char, start: starts[i], end: ends[i] };
      words.push(current);
    }
  });
  return words;
}

const byStart = bisector((word: Word) => word.start);

// The last word to have started, so a pause between two words keeps the first one lit; -1 before the first.
export function currentWord(words: Word[], seconds: number) {
  return byStart.right(words, seconds) - 1;
}
