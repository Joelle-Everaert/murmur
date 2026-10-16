// No "use client": it takes a function prop, so it is always rendered from a client component.
import { Fragment, useEffect, useEffectEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { currentWord, type Word } from "@/lib/words";

type Props = {
  words: Word[];
  /** Current position in ms, read once per frame. */
  getTime: () => number;
};

// Takes the text field's place while a take plays. Only colours change, so the words never move under the reader.
export function SpokenText({ words, getTime }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(() => currentWord(words, getTime() / 1000));
  const follow = useEffectEvent(() => setCurrent(currentWord(words, getTime() / 1000)));

  // Per frame, which also catches seeks: timeupdate fires about four times a second, later than most words last.
  useEffect(() => {
    let frame = requestAnimationFrame(function tick() {
      follow();
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // A long text scrolls inside the card like the field does. Centring the word only moves the box when the line changes.
  useEffect(() => {
    const box = boxRef.current;
    const word = box?.children[current];
    if (box && word instanceof HTMLElement) box.scrollTop = word.offsetTop - box.clientHeight / 2;
  }, [current]);

  return (
    // Sized like the four-row field, so the card keeps its height.
    <div
      ref={boxRef}
      className="relative box-content h-[4lh] overflow-y-auto scroll-smooth px-[18px] pt-2 pb-4 text-[17px] leading-[1.6] motion-reduce:scroll-auto"
    >
      {words.map((word, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <span
            className={cn(
              "rounded-xs transition-[color,background-color,box-shadow] duration-120 ease-linear",
              i < current && "text-ink",
              // The ring pads the tint without taking any room. Stronger than --word-tint, which barely shows on a moving word.
              i === current && "bg-cobalt/18 text-ink ring-2 ring-cobalt/18 dark:bg-cobalt/50 dark:ring-cobalt/50",
              i > current && "text-ink-2",
            )}
          >
            {word.text}
          </span>
        </Fragment>
      ))}
    </div>
  );
}
