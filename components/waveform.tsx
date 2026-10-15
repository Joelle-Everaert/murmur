// No "use client": it takes a function prop, so it is always rendered from a client component.
import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef } from "react";
import { scaleLinear } from "d3-scale";
import { area, curveBasis } from "d3-shape";
import { cn, formatSeconds } from "@/lib/utils";

// The SVG only stretches sideways (preserveAspectRatio="none"), so x runs in these units and y stays in pixels: HEIGHT is h-7.
const WIDTH = 1000;
const HEIGHT = 28;
const MIDDLE = HEIGHT / 2;

type Props = {
  peaks: number[];
  time: number;
  duration: number;
  playing: boolean;
  /** Current position in ms, read once per frame while playing. */
  getTime: () => number;
  onSeek: (ms: number) => void;
  label: string;
  className?: string;
};

export function Waveform({ peaks, time, duration, playing, getTime, onSeek, label, className }: Props) {
  const clipId = useId();
  const clipRef = useRef<SVGRectElement>(null);
  const headRef = useRef<SVGLineElement>(null);
  // `|| 1`: a zero-length domain would put every point in the middle.
  const x = scaleLinear([0, duration || 1], [0, WIDTH]).clamp(true);
  const y = scaleLinear([0, 1], [0, MIDDLE]);
  const step = duration / Math.max(1, peaks.length - 1);
  const path = area<number>()
    .x((_, i) => x(i * step))
    .y0((peak) => MIDDLE - y(peak))
    .y1((peak) => MIDDLE + y(peak))
    .curve(curveBasis)(peaks);

  // Set on the DOM rather than rendered, so React's renders never pull them back behind the frame loop.
  const place = useEffectEvent((ms: number) => {
    clipRef.current?.setAttribute("width", String(x(ms)));
    headRef.current?.setAttribute("transform", `translate(${x(ms)} 0)`);
    headRef.current?.setAttribute("visibility", ms > 0 ? "visible" : "hidden");
  });
  const follow = useEffectEvent(() => place(getTime()));

  useLayoutEffect(() => {
    if (!playing) place(time);
  }, [playing, time, duration]);

  // `time` comes from timeupdate, which fires about four times a second: too coarse to move the progress smoothly.
  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function tick() {
      follow();
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const shape = (
    <path
      d={path ?? undefined}
      fill="currentColor"
      fillOpacity={0.14}
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
    />
  );

  function seekAt(event: React.PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    onSeek(x.invert(((event.clientX - box.left) / box.width) * WIDTH));
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration / 1000)}
      aria-valuenow={Math.round(time / 1000)}
      aria-valuetext={`${formatSeconds(time)} of ${formatSeconds(duration)}`}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        seekAt(event);
      }}
      onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && seekAt(event)}
      onKeyDown={(event) => {
        const delta = event.key === "ArrowLeft" ? -5000 : event.key === "ArrowRight" ? 5000 : 0;
        if (!delta) return;
        event.preventDefault();
        onSeek(Math.min(duration, Math.max(0, time + delta)));
      }}
      // pan-y: a horizontal drag seeks, a vertical one still scrolls the page.
      className={cn("h-7 cursor-pointer touch-pan-y rounded-sm outline-none focus-visible:ring-1 focus-visible:ring-ink", className)}
    >
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="size-full overflow-visible">
        <clipPath id={clipId}>
          <rect ref={clipRef} height={HEIGHT} />
        </clipPath>
        <g className="text-line-2">{shape}</g>
        <g className="text-cobalt" clipPath={`url(#${clipId})`}>
          {shape}
        </g>
        <line ref={headRef} y2={HEIGHT} strokeWidth={1.5} vectorEffect="non-scaling-stroke" className="stroke-cobalt" />
      </svg>
    </div>
  );
}
