# Murmur

A mini voice studio built on the ElevenLabs API.

Murmur is named after a murmuration, a flock of starlings moving as one body. Its centrepiece is a sphere of particles that breathes at rest, sweeps while a voice is being generated and spikes with every syllable as it speaks. Everything else stays monochrome, so the voice is the only thing with colour.

> **Status: work in progress.** The design system and the visualizer are done. The ElevenLabs API wiring, the studio, the voice picker and the session history are next.

## The visualizer

`components/particle-sphere.tsx` renders the sphere. One component covers everything from 40px thumbnails to the main stage.

- **Geometry:** 3,400 points on a Fibonacci sphere (1,400 under 260px, 400 under 80px so thumbnails stay dotted), rotated in 3D and projected with perspective. Near dots are larger and darker, far ones smaller and greyer.
- **Idle:** slow rotation, a 6s breath and a surface that swells under soft 3D noise.
- **Generating:** rotation speeds up and a raised band sweeps from pole to pole, dimming the rest of the sphere.
- **Playing:** the amplitude is smoothed (about 100ms) so the motion never jitters. Loud syllables raise spikes where a faster noise peaks, and pushed particles turn cobalt.
- **Trails:** each frame lays the panel colour over the previous one at 24% opacity instead of clearing it.
- **Voice signature:** the `voice_id` is hashed into a seed, an amount of wobble and an oval ratio. The same voice always draws the same sphere, in the voice picker, the studio and the history.
- **Reduced motion:** with `prefers-reduced-motion`, the sphere renders once, at rest.

Try it on `/playground`: switch states, voices and themes, with a fake amplitude envelope standing in for real audio.

### Why Canvas 2D, and where D3 fits

3,400 particles redrawn at 60fps are too many for SVG, and the sphere doesn't need WebGL. Canvas 2D with a few lines of rotation and projection maths keeps it light, with no 3D dependency.

D3 does what it is best at: `d3-scale` maps amplitude to spike height and depth to dot size and opacity, and `d3-interpolate` builds the grey to cobalt colour ramp in Lab space so it blends cleanly in both themes. The rendering engine is a plain function outside React. The component only starts and stops it, and Motion drives the transitions between states.

### Techniques and credits

The sphere combines well-known techniques:

- **Fibonacci lattice** for evenly spread points on a sphere (Álvaro González, *Measurement of areas on a sphere using Fibonacci and latitude-longitude lattices*, 2010).
- **Product-of-sines noise**, a common shader trick for smooth noise without a noise library.
- **Canvas trails** by painting a translucent background instead of clearing.
- **FNV-1a hash** (Fowler-Noll-Vo) for the voice signature.

The tuning of the states and colours started from a prototype made in Claude Design.

## Stack

- [Next.js 16](https://nextjs.org) (App Router), React 19, TypeScript
- [TanStack Query](https://tanstack.com/query) for the calls to the API routes: the studio and the voice picker share one cached voice list, and each generation runs as a mutation
- [Tailwind CSS 4](https://tailwindcss.com) and [shadcn/ui](https://ui.shadcn.com)
- [Motion](https://motion.dev) for transitions
- [d3-scale](https://d3js.org/d3-scale) and [d3-interpolate](https://d3js.org/d3-interpolate) for the visualizer mappings
- Sora and Geist Mono

## Run locally

```bash
pnpm install
pnpm dev
```

Then open [http://localhost:343](http://localhost:343).

Add `MOCK_TTS=1` to `.env.local` to test generation without spending characters (`pnpm dev` only, production ignores it): after a 3s wait, `/api/tts/timestamps` returns the chosen voice's preview instead of your text, with word timings paced at 15 characters a second.

| Route | What it shows |
| --- | --- |
| `/` | Studio: write text, pick a voice, generate speech |
| `/playground` | The particle sphere on its own |
