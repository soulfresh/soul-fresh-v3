# Intro Corner Move Design

## Goal

Add a second part to the intro experiment (`src/app/experiments/intro/`).
The logo already stretches into the centre of the window when the page
loads. When the page is scrolled past a set distance, the logo should
stretch into the top-left corner at a smaller size, and stretch back out
when scrolled back up.

## Background

- The entrance stretches each word in from offscreen with `stretchShape`
  (`src/app/experiments/stretch/stretch.ts`). Each word can stretch as one
  shape or letter by letter with a stagger (`WordMotion.tsx`).
- `stretchPoints` moves each point `p` towards `p * scale + d`, where `d`
  is `distance` along `angle`, and already accepts separate timing points.
  `stretchShape` doesn't expose that.
- The intro SVG is fixed to the window, with `preserveAspectRatio="xMidYMid
  meet"` and a viewBox around the logo's bounds. The page does not scroll
  yet.

## Decisions

- **Triggered and timed, not scrubbed.** Scrolling past the trigger plays
  the corner move over its own play length. Scrolling back above it plays
  the move in reverse from wherever it is.
- **The corner move is a second stretch, applied to the entrance's
  output.** If both are running, they blend rather than queue.
- **The corner target is set in screen pixels** (height and margin); the
  move's scale, direction and distance are worked out from it.
- **The corner move has its own settings**, mirroring the entrance's.
- **Clicking the logo** scrolls the page to the top, snaps the corner move
  back to its start without animating, then replays the entrance (and
  moves on to the next logo, as now).

## Corner transform

Both words share one scale `s` and one displacement `d`, so the logo keeps
its layout in the corner. In logo coordinates, with the logo's bounds
`(x1, y1)–(x2, y2)`, the viewBox centred at `(cx, cy)`, the window `W × H`
CSS px and `fit` the viewBox-to-window scale (as the entrance already
computes):

- `s = cornerHeight / ((y2 - y1) * fit)`
- The corner's top-left in logo coordinates:
  `T = ((margin - W / 2) / fit + cx, (margin - H / 2) / fit + cy)`
- `d = T - s * (x1, y1)`, so the logo's top-left lands on `T`.
- `angle = atan2(d.y, d.x)` in degrees and `distance = |d|`, passed to the
  stretch with `scale: s`.

The stretch scales around the logo's origin (the start of the "Soul"
baseline), so the angle is that of `d`, not exactly the line between the
centred and cornered logo. The sweep still runs up and to the left. This
is recomputed on resize.

## Composition

Each frame, for each word:

1. The entrance gives each letter's points at its progress (home once it
   has finished).
2. The corner move stretches those points with the corner transform at
   the corner progress, split and staggered by the corner's `WordMotion`.

The corner move times its points by their **home** positions, not their
current ones, so its sweep is the same whether or not the entrance has
finished. `stretchShape` gains an optional `timing` shape (same structure
as `shape`) to support this, passed through to `stretchPoints`. When
`controlsFollowAnchors` is set, anchor timing is taken from the timing
shape.

## Timeline

A `useTimeline(totalSeconds)` hook owns one phase's progress and run,
extracted from the existing `requestAnimationFrame` loop:

- `progress` (0–1), `play(to)` to animate from the current progress to
  `to` over `|to - progress| × totalSeconds`, `replay()` to play from 0,
  and `scrub(value)` to stop and jump (for the Progress slider, and
  `scrub(0)` to snap the corner move back on click).
- The entrance and the corner move each use one. The entrance plays to 1
  on mount, on Replay and on click.
- The corner move plays to 1 when `window.scrollY` passes the trigger and
  to 0 when it drops back below. A scroll listener tracks which side of
  the trigger the page is on, and only a change of side calls `play`.

Each phase's `totalSeconds` is worked out as now: the longer of "Soul"'s
stagger and "Fresh"'s delay plus stagger, plus the play length.

## Settings panel

Two collapsible `<details>` groups, **Entrance** (open) and **Corner**
(closed), each with:

- Progress, Progress easing, Point duration, Point easing, Play length
- A "Soul" section and a "Fresh" section (split, stagger, stagger easing,
  stagger from last letter), "Fresh" with its Delay

The Corner group adds **Scroll trigger (px)**, **Corner height (px)** and
**Corner margin (px)**. The Replay button stays at the bottom of the panel.
`Range` gains a `px` unit, and Play length steps by 0.05s so the corner's
0.6s default sits on a step.

Defaults:

| | Entrance | Corner |
|---|---|---|
| Play length | 2s | 0.6s |
| Point duration | 30% | 30% |
| Point easing | easeInOutCubic | easeInOutCubic |
| Progress easing | linear | linear |
| Soul | whole word | whole word |
| Fresh | letters, 0.5s easeOutCubic | whole word |
| Fresh delay | 0s | 0s |
| Scroll trigger | | 200px |
| Corner height | | 48px |
| Corner margin | | 24px |

## Page

The intro page becomes tall enough to scroll (`min-height: 400vh` on the
page) with the logo and panel still fixed. The "← Experiments" link stays
at the top of the page and scrolls away.

## Code structure

- `stretch/stretch.ts`: optional `timing` shape on `stretchShape`.
- `intro/useTimeline.ts`: the phase timeline hook.
- `intro/corner.ts`: `cornerTransform(...)`, a pure function returning
  `{ scale, angle, distance }` from the logo bounds, viewBox, window size,
  corner height and margin.
- `intro/PhaseControls.tsx`: one `<details>` group of phase settings,
  built from the existing `Range`, `EasingSelect` and
  `WordMotionControls`, with a slot for extra settings.
- `intro/IntroPrototype.tsx`: holds the two phases' settings, scroll
  tracking and click handling, and composes the two stretches.

## Testing

There is no test framework. Checks:

- `yarn cli lint`.
- A scratch script that prints `cornerTransform` for a sample logo and
  window, confirming the scaled logo's top-left lands at the margin and
  its height matches the corner height.
- In the browser: the entrance is unchanged; scrolling past 200px moves
  the logo to the corner at 48px tall, 24px in; scrolling back reverses
  it; scrolling past the trigger during the entrance blends the two;
  clicking scrolls to the top and replays the entrance with the logo
  centred; resizing keeps the corner position.

## Out of scope

- The production homepage. This stays an experiment.
- Scrubbing the corner move by scroll position.
- Moving the "← Experiments" link or panel out of the corner's way.
