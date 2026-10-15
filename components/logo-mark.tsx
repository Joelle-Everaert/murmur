const COUNT = 36;
const TILT = 0.5; // radians around the x axis, so the pole doesn't face the viewer

// Fibonacci sphere, orthographic projection. z = 1 is closest to the viewer.
export const DOTS = Array.from({ length: COUNT }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / COUNT;
  const ring = Math.sqrt(1 - y * y);
  const angle = i * Math.PI * (3 - Math.sqrt(5));
  const x = Math.cos(angle) * ring;
  const z0 = Math.sin(angle) * ring;
  const yTilted = y * Math.cos(TILT) - z0 * Math.sin(TILT);
  const z = y * Math.sin(TILT) + z0 * Math.cos(TILT);
  const depth = (z + 1) / 2;
  return {
    cx: +(12 + x * 10).toFixed(2),
    cy: +(12 + yTilted * 10).toFixed(2),
    r: +(0.7 + depth * 0.9).toFixed(2),
    opacity: +(0.45 + depth * 0.55).toFixed(2),
    z,
  };
}).sort((a, b) => a.z - b.z);

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      {DOTS.map(({ cx, cy, r, opacity }, i) => (
        <circle key={i} cx={cx} cy={cy} r={r} opacity={opacity} />
      ))}
    </svg>
  );
}
