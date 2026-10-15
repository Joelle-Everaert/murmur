// No "use client": it takes a function prop, so it is always rendered from a client component.
// Reproduction of visualizer 4a, tuned in Claude Design.
// D3: scales and colour ramp only. Motion: transition values. Canvas 2D + rAF: rendering.
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  animate,
  useMotionValue,
  useReducedMotion,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";
import { scaleLinear, scalePow } from "d3-scale";
import { interpolateLab, interpolateObject, interpolateRgb, quantize } from "d3-interpolate";
import type { Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";

// `far` is the grey of the back dots, tuned per theme. `surface` and `paper` mirror the tokens in app/globals.css: a canvas
// can't read a CSS variable.
const COLORS = {
  light: {
    surface: "#FFFFFF",
    paper: "#F7F7F5",
    ink: "#141414",
    far: "#B0B0AC",
    cobalt: "#2F5BD3",
  },
  dark: {
    surface: "#151515",
    paper: "#0C0C0C",
    ink: "#F2F2EF",
    far: "#5C5C59",
    cobalt: "#86A6FF",
  },
} as const;

const SPEED = { loading: 0.03, idle: 0.16, generating: 0.3 }; // rad/s
const START_YAW = 0.5; // rad
const PITCH = 0.38; // rad around x, so a pole doesn't face the viewer
const CAMERA = 3.3; // distance in sphere radii
const RADIUS = 0.31; // × the canvas's shorter side
const TRAIL = 0.24; // panel colour laid over each frame instead of clearing
const BAND_PERIOD = 1.9; // s, pole to pole
const SHIMMER_PERIOD = 1.9; // s, edge to edge
const FOLLOW = 0.16; // amplitude follow rate per frame, ≈100ms at 60fps
const VOICE_BLEND = { duration: 0.5, ease: [0.65, 0, 0.35, 1] } as const;
const SETTLE_MS = 500; // long enough for the amplitude follow to fall below a visible spike
const STEPS = 16; // colour ramp resolution, per axis

// Voice signature: three independent bytes of an FNV-1a hash of voice_id.
function voiceSignature(voiceId: string) {
  let hash = 2166136261;
  for (let i = 0; i < voiceId.length; i++)
    hash = Math.imul(hash ^ voiceId.charCodeAt(i), 16777619);
  const byte = (n: number) => ((hash >>> (n * 8)) & 0xff) / 255;
  return {
    seed: 1 + byte(0) * 6,
    wobble: 0.55 + byte(1) * 0.8,
    aspect: 1.06 + byte(2) * 0.1,
  };
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
function fibonacciSphere(count: number) {
  const points = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 2;
    const ring = Math.sqrt(1 - y * y);
    points[i * 3] = Math.cos(i * GOLDEN_ANGLE) * ring;
    points[i * 3 + 1] = y;
    points[i * 3 + 2] = Math.sin(i * GOLDEN_ANGLE) * ring;
  }
  return points;
}

// The loading look as SVG paths, one per depth layer: the server can render it, a canvas stays blank until
// the page hydrates. Same projection as the engine's first frame; 100 viewBox units = the shorter side.
const GHOST_LAYERS = 4;
const GHOST_PATHS = (() => {
  const points = fibonacciSphere(3400);
  const { aspect } = voiceSignature("");
  const layers: string[] = Array.from({ length: GHOST_LAYERS }, () => "");
  for (let i = 0; i < points.length / 3; i++) {
    const rotatedX = points[i * 3] * aspect * Math.cos(START_YAW) + points[i * 3 + 2] * Math.sin(START_YAW);
    const rotatedZ = -points[i * 3] * aspect * Math.sin(START_YAW) + points[i * 3 + 2] * Math.cos(START_YAW);
    const tiltedY = points[i * 3 + 1] * Math.cos(PITCH) - rotatedZ * Math.sin(PITCH);
    const tiltedZ = points[i * 3 + 1] * Math.sin(PITCH) + rotatedZ * Math.cos(PITCH);
    const perspective = CAMERA / (CAMERA - tiltedZ);
    const layer = Math.min(GHOST_LAYERS - 1, Math.floor(((tiltedZ + 1) / 2) * GHOST_LAYERS));
    const x = (rotatedX * perspective * RADIUS * 100).toFixed(1);
    const y = (-tiltedY * perspective * RADIUS * 100).toFixed(1);
    layers[layer] += `M${x} ${y}h0`;
  }
  return layers;
})();

// D3: tunable mappings, built once per theme.
function buildStyle(theme: Theme) {
  const colors = COLORS[theme];
  const byDepth = interpolateLab(colors.far, colors.ink);
  return {
    // ramp[depthStep * STEPS + heatStep]: far grey → ink with depth, then towards cobalt with heat.
    ramp: Array.from({ length: STEPS }, (_, i) =>
      quantize(interpolateRgb(byDepth(i / (STEPS - 1)), colors.cobalt), STEPS),
    ).flat(),
    opacity: scalePow().exponent(2).domain([0, 1]).range([0.16, 1]).clamp(true),
    size: scaleLinear().domain([0, 1]).range([0.55, 1.45]).clamp(true),
    spike: scalePow()
      .exponent(2)
      .domain([0, 1])
      .range([0.07, 0.67])
      .clamp(true),
    heat: scaleLinear().domain([0, 0.12]).range([0, 1]).clamp(true),
  };
}

type Panel = "surface" | "paper";

type Look = { theme: Theme; voiceId: string; panel: Panel };

function deriveLook({ theme, voiceId, panel }: Look) {
  const style = buildStyle(theme);
  const trailColor = COLORS[theme][panel];
  // A plain 24% fade stalls a few levels short of the panel (8-bit rounding) and leaves ghosts.
  // So each frame pushes past the panel colour (dark: fade towards a darker grey; light: add a few
  // levels, since nothing is lighter than white), then a lighten/darken pass snaps it back exactly.
  // Dots are always lighter (dark) or darker (light) than the panel, so the snap never touches them.
  const dark = theme === "dark";
  const fadeColor = dark ? interpolateRgb(trailColor, "#000000")(0.3) : trailColor;
  return { style, trailColor, dark, fadeColor, voice: voiceSignature(voiceId) };
}

type SphereOptions = {
  /** false draws one still frame on each resize. */
  animated: boolean;
  /** Theme, voice and panel colour, read each frame: restarting the engine would blank the canvas. */
  readLook: () => Look;
  speed: MotionValue<number>;
  band: MotionValue<number>;
  ghost: MotionValue<number>;
  /** Rotation, kept by the caller so a restart (theme, voice) doesn't jump. */
  yaw: { current: number };
  /** Noise time in seconds, kept the same way: a still frame freezes where the live sphere stopped. */
  clock: { current: number };
  /** Target amplitude for this frame, 0 when not playing. */
  readAmplitude: () => number;
};

// The canvas engine, no React: draws until the returned function stops it.
function startSphere(
  canvas: HTMLCanvasElement,
  { animated, readLook, speed, band, ghost, yaw, clock, readAmplitude }: SphereOptions,
) {
  const ctx = canvas.getContext("2d")!;
  let look = readLook();
  let { style, trailColor, dark, fadeColor, voice } = deriveLook(look);

  let width = 0;
  let height = 0;
  let points = new Float32Array(0);
  // Per-dot buffers, filled each frame then drawn back to front.
  let dotX = points,
    dotY = points,
    dotSize = points,
    dotOpacity = points,
    dotDepth = points;
  let dotColor = new Uint16Array(0);
  let order = new Uint16Array(0);
  let raf = 0;
  let lastFrame = performance.now();
  let smoothedAmplitude = 0;
  let voiceBlend: AnimationPlaybackControls | undefined;

  function draw(time: number, amplitude: number, bandStrength: number, ghostStrength: number) {
    // Hides the server-rendered stand-in, now that the canvas shows the sphere.
    canvas.dataset.started = "";
    const next = readLook();
    if (next.theme !== look.theme || next.voiceId !== look.voiceId || next.panel !== look.panel) {
      // The trail snap only pulls towards the panel from one side, so a new panel colour starts from a clean fill.
      const newPanel = next.theme !== look.theme || next.panel !== look.panel;
      const newVoice = next.voiceId !== look.voiceId;
      const previous = voice;
      look = next;
      ({ style, trailColor, dark, fadeColor, voice } = deriveLook(look));
      // Starts from the blended shape when a switch lands mid-blend, so the sphere never jumps.
      if (newVoice && animated) {
        const blend = interpolateObject(previous, voice);
        voice = previous;
        voiceBlend?.stop();
        voiceBlend = animate(0, 1, { ...VOICE_BLEND, onUpdate: (t) => (voice = blend(t)) });
      }
      if (newPanel && animated) {
        ctx.fillStyle = trailColor;
        ctx.fillRect(0, 0, width, height);
      }
    }

    if (animated) {
      ctx.globalAlpha = TRAIL;
      ctx.fillStyle = fadeColor;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
      if (!dark) {
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = "rgb(4 4 4)";
        ctx.fillRect(0, 0, width, height);
      }
      ctx.globalCompositeOperation = dark ? "lighten" : "darken";
      ctx.fillStyle = trailColor;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "source-over";
    } else ctx.clearRect(0, 0, width, height);

    const radius = Math.min(width, height) * RADIUS;
    const centerX = width / 2;
    const centerY = height / 2;
    const cosYaw = Math.cos(yaw.current);
    const sinYaw = Math.sin(yaw.current);
    const cosPitch = Math.cos(PITCH);
    const sinPitch = Math.sin(PITCH);
    const baseDotSize = width < 36 ? 0.7 : width < 260 ? 0.95 : 1.35;
    const { seed } = voice;
    const bandY = ((time / BAND_PERIOD) % 1) * 2.8 - 1.4; // starts and ends off the sphere
    const shimmerAt = ((time / SHIMMER_PERIOD) % 1) * 3.6 - 1.8; // same, along the diagonal
    const breath = 0.015 * Math.sin(time * 1.05); // ~6s cycle

    for (let i = 0; i < points.length / 3; i++) {
      const x = points[i * 3];
      const y = points[i * 3 + 1];
      const z = points[i * 3 + 2];

      // Idle: slow 3D noise as a product of sines, the surface swells.
      const swell =
        Math.sin(2.7 * x + time * 0.6 + seed) *
        Math.sin(3.1 * y - time * 0.45 + seed * 0.7) *
        Math.sin(2.9 * z + time * 0.5);
      let distance = 1 + 0.07 * voice.wobble * swell * (1 - ghostStrength) + breath;

      // Generating: gaussian band sweeping pole to pole, raised 4.5%.
      const inBand = bandStrength * Math.exp(-((y - bandY) ** 2) / 0.03);
      distance += 0.045 * inBand;

      // Playing: faster, higher-frequency noise; only its peaks spike.
      let heat = 0;
      if (amplitude > 0.001) {
        const peak = Math.max(
          0,
          Math.sin(6.3 * x + time * 2.1 + seed) *
            Math.sin(5.7 * y - time * 1.6) *
            Math.sin(6.1 * z + time * 1.8),
        );
        distance += amplitude * style.spike(peak);
        heat = style.heat(amplitude * peak);
      }

      // Rotate around y (yaw), tilt around x (pitch), perspective project.
      const pointX = x * distance * voice.aspect;
      const pointY = y * distance;
      const pointZ = z * distance;
      const rotatedX = pointX * cosYaw + pointZ * sinYaw;
      const rotatedZ = -pointX * sinYaw + pointZ * cosYaw;
      const tiltedY = pointY * cosPitch - rotatedZ * sinPitch;
      const tiltedZ = pointY * sinPitch + rotatedZ * cosPitch;
      const perspective = CAMERA / (CAMERA - tiltedZ);
      const depth = Math.min(1, Math.max(0, (tiltedZ / distance + 1) / 2)); // 0 back → 1 front

      dotX[i] = centerX + rotatedX * radius * perspective;
      dotY[i] = centerY - tiltedY * radius * perspective;
      dotSize[i] = baseDotSize * style.size(depth) * perspective;
      // Dim outside the band to 55%; pushed particles stay vivid.
      const opacity = Math.max(
        style.opacity(depth) * (1 - bandStrength * 0.45 * (1 - inBand)),
        heat,
      );
      // Loading: a pale, still sphere crossed by a diagonal shimmer, a skeleton made of dots.
      const shimmer = Math.exp(-(((rotatedX + tiltedY * 0.45) * perspective - shimmerAt) ** 2) / 0.14);
      const ghostOpacity = 0.07 + 0.1 * depth + 0.5 * shimmer * (0.35 + 0.65 * depth);
      dotOpacity[i] = opacity + (ghostOpacity - opacity) * ghostStrength;
      dotColor[i] =
        Math.round(depth * (STEPS - 1)) * STEPS +
        Math.round(heat * (STEPS - 1));
      dotDepth[i] = tiltedZ;
    }

    // Back to front, so far dots never cover near ones.
    order.sort((a, b) => dotDepth[a] - dotDepth[b]);
    let currentColor = -1;
    for (const i of order) {
      if (dotColor[i] !== currentColor)
        ctx.fillStyle = style.ramp[(currentColor = dotColor[i])];
      ctx.globalAlpha = dotOpacity[i];
      ctx.beginPath();
      ctx.arc(dotX[i], dotY[i], dotSize[i] / 2, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function loop(now: number) {
    const elapsed = Math.min(0.05, (now - lastFrame) / 1000);
    // Integrate rotation so speed changes never jump.
    yaw.current += speed.get() * elapsed;
    clock.current += elapsed;
    lastFrame = now;
    // Follow, not spring: tracks syllables without jitter, where a spring lags behind speech.
    smoothedAmplitude += (readAmplitude() - smoothedAmplitude) * FOLLOW;
    draw(clock.current, smoothedAmplitude, band.get(), ghost.get());
    raf = requestAnimationFrame(loop);
  }

  const observer = new ResizeObserver(([entry]) => {
    ({ width, height } = entry.contentRect);
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (animated) {
      // Resizing clears to transparent: start the trails from the opaque panel colour.
      ctx.fillStyle = trailColor;
      ctx.fillRect(0, 0, width, height);
    }

    // TODO: 4 density steps; any denser and the dots merge into a solid disc at that size.
    const count = width < 36 ? 160 : width < 80 ? 400 : width < 260 ? 1400 : 3400;
    if (count * 3 !== points.length) {
      points = fibonacciSphere(count);
      [dotX, dotY, dotSize, dotOpacity, dotDepth] = Array.from(
        { length: 5 },
        () => new Float32Array(count),
      );
      dotColor = new Uint16Array(count);
      order = Uint16Array.from({ length: count }, (_, i) => i);
    }
    if (!animated) draw(clock.current, 0, 0, ghost.get());
  });
  observer.observe(canvas);
  if (animated) raf = requestAnimationFrame(loop);

  return () => {
    observer.disconnect();
    cancelAnimationFrame(raf);
    voiceBlend?.stop();
  };
}

export type SphereMode = "loading" | "idle" | "generating" | "playing";

type ParticleSphereProps = {
  mode?: SphereMode;
  voiceId: string;
  theme?: Theme;
  /** Current RMS 0..1, read once per frame while playing (e.g. from an AnalyserNode). */
  getAmplitude?: () => number;
  /** Forces the still render; the OS reduced-motion setting applies either way. */
  reduced?: boolean;
  /** false renders one still frame (thumbnails). */
  live?: boolean;
  /** Token behind the sphere, which the trails fade into. */
  panel?: Panel;
  className?: string;
};

export function ParticleSphere({
  mode = "idle",
  voiceId,
  theme = "light",
  getAmplitude,
  reduced: forceReduced = false,
  live = true,
  panel = "surface",
  className,
}: ParticleSphereProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion() || forceReduced;
  // A sphere that stops being live keeps drawing a moment, so its spikes settle before it freezes.
  const [settling, setSettling] = useState(false);
  const [wasLive, setWasLive] = useState(live);
  if (live !== wasLive) {
    setWasLive(live);
    if (!live) setSettling(true);
  }
  useEffect(() => {
    if (!settling) return;
    const timer = setTimeout(() => setSettling(false), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [settling]);
  const animated = (live || settling) && !reduced;
  const yaw = useRef(START_YAW);
  const clock = useRef(0);

  // Motion values: everything that transitions between modes.
  const speed = useMotionValue(SPEED.idle);
  const band = useMotionValue(0); // generating sweep strength 0..1
  const ghost = useMotionValue(mode === "loading" ? 1 : 0); // loading look strength 0..1

  useEffect(() => {
    const generating = mode === "generating";
    const loading = mode === "loading";
    const speedAnimation = animate(
      speed,
      loading ? SPEED.loading : generating ? SPEED.generating : SPEED.idle,
      { duration: 0.6, ease: "easeInOut" },
    );
    const bandAnimation = animate(band, generating ? 1 : 0, {
      duration: generating ? 0.4 : 0.3,
      ease: "easeOut",
    });
    // A still frame is only redrawn when the engine restarts, so it needs the final value right away.
    if (!animated) ghost.jump(loading ? 1 : 0);
    const ghostAnimation = animate(ghost, loading ? 1 : 0, {
      duration: 0.6,
      ease: "easeOut",
    });
    return () => {
      speedAnimation.stop();
      bandAnimation.stop();
      ghostAnimation.stop();
    };
  }, [mode, animated, speed, band, ghost]);

  // Reads the latest mode and source each frame, so mode changes never restart the engine.
  const readAmplitude = useEffectEvent(() =>
    mode === "playing" && getAmplitude ? getAmplitude() : 0,
  );

  const readLook = useEffectEvent(() => ({ theme, voiceId, panel }));
  // A live sphere picks up a new theme or voice on its next frame; a still one only draws when it starts.
  const restartKey = animated ? "live" : `${theme} ${voiceId} ${panel}`;

  useEffect(
    () =>
      startSphere(canvasRef.current!, {
        animated,
        readLook: () => readLook(),
        speed,
        band,
        ghost,
        yaw,
        clock,
        readAmplitude: () => readAmplitude(),
      }),
    [restartKey, animated, speed, band, ghost],
  );

  return (
    <div className={cn("relative size-full", className)}>
      <canvas ref={canvasRef} aria-hidden className="peer absolute inset-0 block size-full" />
      {mode === "loading" && (
        <svg
          aria-hidden
          viewBox="-50 -50 100 100"
          className="absolute inset-0 size-full text-ink peer-data-[started]:hidden"
        >
          {GHOST_PATHS.map((path, layer) => {
            const depth = (layer + 0.5) / GHOST_LAYERS;
            const perspective = CAMERA / (CAMERA - (depth * 2 - 1));
            // The canvas redraws each dot over its 76% trail, so it settles darker than one frame's opacity.
            const frameOpacity = 0.07 + 0.1 * depth;
            const settled = frameOpacity / (1 - (1 - TRAIL) * (1 - frameOpacity));
            return (
              <path
                key={layer}
                d={path}
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth={1.35 * (0.55 + 0.9 * depth) * perspective}
                vectorEffect="non-scaling-stroke"
                // Lighter at the back, as the engine's depth ramp turns far dots grey.
                opacity={settled * (0.5 + 0.5 * depth)}
              />
            );
          })}
        </svg>
      )}
    </div>
  );
}
