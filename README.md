# Murmur

A mini voice studio built on the ElevenLabs API.

Murmur is named after a murmuration, a flock of starlings moving as one body. Its centrepiece is a sphere of particles that breathes at rest, sweeps while a voice is being generated and spikes with every syllable as it speaks. Everything else stays monochrome, so the voice is the only thing with colour.

Live at [murmur.joelle-everaert.com](https://murmur.joelle-everaert.com). The first five generations are free, then you add your own ElevenLabs key.

## What it does

- **Write:** up to 500 characters, with audio tags like `[laughs]` or `[whispers]` inserted at the caret, and example texts to start from.
- **Pick a voice:** search, filter by category or gender, and preview each voice before choosing it.
- **Set the scene:** presets such as "Old radio" or "Coffee shop" combine ElevenLabs' audio effects (filter, space, background noise). "Customize" mixes your own.
- **Listen:** the text lights up word by word while it plays, above a waveform you can drag to seek. Change the speed or download the MP3.
- **Come back to it:** every take is kept in the history, where you can search, filter by voice, replay, download and delete.

Takes are saved in the browser only (IndexedDB), audio included. Clearing the site's data deletes them.

### Using your own key

Add a key in Settings to keep going after the free generations. A restricted key is enough, with **Text to Speech** access and **Voices** read.

The key is checked by listing the voices, which costs nothing, then saved in the browser's `localStorage`. It goes through Murmur's API routes to reach ElevenLabs, and the server never stores or logs it.

The count of free generations also lives in `localStorage`, so it guides visitors but doesn't protect the site's key. If you deploy Murmur, set a character limit on your key in ElevenLabs.

## The visualizer

`components/particle-sphere.tsx` renders the sphere. One component covers everything from small thumbnails to the main stage.

- **Geometry:** 3,400 points on a Fibonacci sphere (fewer at small sizes, so thumbnails stay dotted), rotated in 3D and projected with perspective. Near dots are larger and darker, far ones smaller and greyer.
- **Loading:** a pale, almost still sphere crossed by a diagonal shimmer. The server sends it as an SVG, so it shows before the canvas starts.
- **Idle:** slow rotation, a 6s breath and a surface that swells under soft 3D noise.
- **Generating:** rotation speeds up and a raised band sweeps from pole to pole, dimming the rest of the sphere.
- **Playing:** the amplitude is smoothed (about 100ms) so the motion never jitters. Loud syllables raise spikes where a faster noise peaks, and pushed particles turn cobalt.
- **Trails:** each frame lays the panel colour over the previous one at 24% opacity instead of clearing it.
- **Voice signature:** the `voice_id` is hashed into a seed, an amount of wobble and an oval ratio. The same voice always draws the same sphere, in the voice picker, the studio and the history.
- **Reduced motion:** with `prefers-reduced-motion`, the sphere renders once, at rest.

Try it on `/playground`: switch states, voices and themes, with a fake amplitude envelope standing in for real audio.

### Why Canvas 2D, and where D3 fits

3,400 particles redrawn at 60fps are too many for SVG, and the sphere doesn't need WebGL. Canvas 2D with a few lines of rotation and projection maths keeps it light, with no 3D dependency.

D3 does what it is best at: `d3-scale` maps amplitude to spike height and depth to dot size and opacity, and `d3-interpolate` builds the colour ramp: grey to ink with depth, in Lab space, then towards cobalt as a particle is pushed out. The rendering engine is a plain function outside React. The component only starts and stops it, and Motion drives the transitions between states.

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
- [d3-scale](https://d3js.org/d3-scale) and [d3-interpolate](https://d3js.org/d3-interpolate) for the visualizer mappings, [d3-shape](https://d3js.org/d3-shape) for the waveform, [d3-array](https://d3js.org/d3-array) to find the word being spoken
- ElevenLabs' `eleven_v4` model, called from the API routes with character timestamps
- Sora and Geist Mono

## Run locally

Create `.env.local` with an ElevenLabs key (Text to Speech access and Voices read):

```bash
ELEVENLABS_API_KEY=sk_...
```

Then install and start:

```bash
pnpm install
pnpm dev
```

Open [http://localhost:343](http://localhost:343).

Add `MOCK_TTS=1` to `.env.local` to test generation without spending characters (`pnpm dev` only, production ignores it): after a 3s wait, `/api/tts/timestamps` returns the chosen voice's preview instead of your text, with word timings paced at 15 characters a second. It still needs a key, to list the voices.

Run the unit tests with Node's own test runner (tested on Node 24, which runs TypeScript directly):

```bash
node --test lib/*.test.ts
```

| Route | What it shows |
| --- | --- |
| `/` | Studio: write text, pick a voice, generate speech |
| `/history` | Every take saved in this browser |
| `/playground` | The particle sphere on its own |

## How I work

1. **Small tickets in [Linear](https://linear.app).** Murmur is split into `JO-*` tickets, usually one per feature and pull request. The ticket numbers are in the commit messages.
2. **The hardest part first.** The sphere was built and tuned alone on `/playground`, before the studio or any API call existed.

## Vibe coding, with guardrails

I built Murmur with [Claude Code](https://claude.com/claude-code), an AI coding agent connected to Linear. The ticket is the brief: I describe what I want there, the agent reads it and writes the code, then I review the result and iterate. The direction, the design choices and the final say are mine.

The agent's rules are versioned in [`CLAUDE.md`](./CLAUDE.md). The two that matter most: reuse the existing design tokens and classes before inventing new ones, and read the docs shipped with the installed version of Next.js instead of coding from memory.

### Skills

Skills are reusable instructions that Claude Code runs as slash commands. These are the ones I use every day at work, to take a ticket from start to pull request:

| Skill | What it does |
| --- | --- |
| `/start` | Picks up a Linear ticket: creates the branch, gathers the context and implements the change |
| `/review` | Reviews the branch from several angles (bugs, reuse, simplicity, scope...) and fixes the issues |
| `/publish` | Commits, pushes and opens the pull request |
| `/deliver` | Chains the three steps above, up to a draft pull request |

Decisions about product behaviour or scope come back to me: the review asks instead of guessing.
