// No "use client": it takes a function prop, so it is always rendered from a client component.
// Reproduction of visualizer 4a, tuned in Claude Design.
// D3: scales and colour ramp only. Motion: transition values. Canvas 2D + rAF: rendering.
import { useEffect, useEffectEvent, useRef } from "react";
import {
  animate,
  useMotionValue,
  useReducedMotion,
  type MotionValue,
} from "motion/react";
import { scaleLinear, scalePow } from "d3-scale";
import { interpolateLab, interpolateRgb, quantize } from "d3-interpolate";
import type { Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";

// `far` is the grey of the back dots, tuned per theme.
const COLORS = {
  light: {
    surface: "#FFFFFF",
    ink: "#141414",
    far: "#B0B0AC",
    cobalt: "#2F5BD3",
  },
  dark: {
    surface: "#151515",
    ink: "#F2F2EF",
    far: "#5C5C59",
    cobalt: "#86A6FF",
  },
} as const;

const SPEED = { idle: 0.16, generating: 0.3 }; // rad/s
const START_YAW = 0.5; // rad
const PITCH = 0.38; // rad around x, so a pole doesn't face the viewer
const CAMERA = 3.3; // distance in sphere radii
const RADIUS = 0.31; // × the canvas's shorter side
const TRAIL = 0.24; // panel colour laid over each frame instead of clearing
const BAND_PERIOD = 1.9; // s, pole to pole
const FOLLOW = 0.16; // amplitude follow rate per frame, ≈100ms at 60fps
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

// D3: tunable mappings, built once per theme.
function buildStyle(theme: Theme) {
  const colors = COLORS[theme];
  const byDepth = interpolateLab(colors.far, colors.ink);
  return {
    surface: colors.surface,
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

type SphereOptions = {
  theme: Theme;
  voiceId: string;
  /** false draws one still frame on each resize. */
  animated: boolean;
  background?: string;
  speed: MotionValue<number>;
  band: MotionValue<number>;
  /** Rotation, kept by the caller so a restart (theme, voice) doesn't jump. */
  yaw: { current: number };
  /** Target amplitude for this frame, 0 when not playing. */
  readAmplitude: () => number;
};

// The canvas engine, no React: draws until the returned function stops it.
function startSphere(
  canvas: HTMLCanvasElement,
  {
    theme,
    voiceId,
    animated,
    background,
    speed,
    band,
    yaw,
    readAmplitude,
  }: SphereOptions,
) {
  const ctx = canvas.getContext("2d")!;
  const style = buildStyle(theme);
  const trailColor = background ?? style.surface;
  // A plain 24% fade stalls a few levels short of the panel (8-bit rounding) and leaves ghosts.
  // So each frame pushes past the panel colour (dark: fade towards a darker grey; light: add a few
  // levels, since nothing is lighter than white), then a lighten/darken pass snaps it back exactly.
  // Dots are always lighter (dark) or darker (light) than the panel, so the snap never touches them.
  const dark = theme === "dark";
  const fadeColor = dark ? interpolateRgb(trailColor, "#000000")(0.3) : trailColor;
  const voice = voiceSignature(voiceId);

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

  function draw(time: number, amplitude: number, bandStrength: number) {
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
      let distance = 1 + 0.07 * voice.wobble * swell + breath;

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
      dotOpacity[i] = Math.max(
        style.opacity(depth) * (1 - bandStrength * 0.45 * (1 - inBand)),
        heat,
      );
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
    // Integrate rotation so speed changes never jump.
    yaw.current += speed.get() * Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    // Follow, not spring: tracks syllables without jitter, where a spring lags behind speech.
    smoothedAmplitude += (readAmplitude() - smoothedAmplitude) * FOLLOW;
    draw(now / 1000, smoothedAmplitude, band.get());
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

    // ponytail: 4 density steps; any denser and the dots merge into a solid disc at that size.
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
    if (!animated) draw(0, 0, 0);
  });
  observer.observe(canvas);
  if (animated) raf = requestAnimationFrame(loop);

  return () => {
    observer.disconnect();
    cancelAnimationFrame(raf);
  };
}

export type SphereMode = "idle" | "generating" | "playing";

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
  /** Panel colour the trails fade into. Defaults to the theme's surface. */
  background?: string;
  className?: string;
};

export function ParticleSphere({
  mode = "idle",
  voiceId,
  theme = "light",
  getAmplitude,
  reduced: forceReduced = false,
  live = true,
  background,
  className,
}: ParticleSphereProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion() || forceReduced;
  const animated = live && !reduced;
  const yaw = useRef(START_YAW);

  // Motion values: everything that transitions between modes.
  const speed = useMotionValue(SPEED.idle);
  const band = useMotionValue(0); // generating sweep strength 0..1

  useEffect(() => {
    const generating = mode === "generating";
    const speedAnimation = animate(
      speed,
      generating ? SPEED.generating : SPEED.idle,
      { duration: 0.6, ease: "easeInOut" },
    );
    const bandAnimation = animate(band, generating ? 1 : 0, {
      duration: generating ? 0.4 : 0.3,
      ease: "easeOut",
    });
    return () => {
      speedAnimation.stop();
      bandAnimation.stop();
    };
  }, [mode, speed, band]);

  // Reads the latest mode and source each frame, so mode changes never restart the engine.
  const readAmplitude = useEffectEvent(() =>
    mode === "playing" && getAmplitude ? getAmplitude() : 0,
  );

  useEffect(
    () =>
      startSphere(canvasRef.current!, {
        theme,
        voiceId,
        animated,
        background,
        speed,
        band,
        yaw,
        readAmplitude: () => readAmplitude(),
      }),
    [theme, voiceId, animated, background, speed, band],
  );

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn("block size-full", className)}
    />
  );
}
