I read the homepage page, the header, projects and about prototypes, their Sass,
the background drawing and gradient, and the shared motion maths. This is a code
audit only. I did not profile on a device, so the ranking below is by how much
work each thing does per frame and while idle, not by measurement.

The short version. The JavaScript is well gated and probably not the main heat
source. The costs that never stop on a phone are video decoding and compositing:
two 960×720 videos playing under animated clip-paths, a full-window blended SVG
layer for the logo that stays mounted after it reaches the corner, a full-window
canvas at DPR 3, and 17 blended titles over a gradient. Two features also run
invisibly on phones because only their CSS was turned off. Bisect on the phone
first with the flags you already have, in this order, a few minutes each:
?off=playback, ?off=video, ?off=header, ?off=drawing, ?off=title, then ?js=off
as the floor.

What runs while the page is idle

These matter most for heat, since nothing stops them when scrolling stops.

- ✅ Videos always use the large encodes. The data has 640×480 small encodes for
  each project, but the source list only reads the large ones. On a phone the
  video is at most about 360 CSS px wide. Pick the small sources below the inset
  breakpoint, with the media attribute on the source elements or in the client.
  Also, playback starts at any intersection, so two videos decode whenever a
  boundary is on screen. A threshold of about 0.5 keeps it to one.
- ✅ The fixed logo SVG stays full-window forever. Once the logo has moved into
  the corner, the window-sized SVG in HeroLogo.tsx stays mounted, with the
  preset's exclusion blend on the whole layer. The compositor blends a
  full-screen layer against the page every frame for the whole scroll. Once the
  corner timeline reaches 1, hide the fixed SVG and fade the static corner logo
  back to opacity 1, and reverse that when the scroll comes back over the
  switch. The corner header already has that logo in place.
- ✅ The background canvas is 3M pixels at 50% opacity. At DPR 3 on an iPhone
  the fixed canvas is roughly 1170×2500, a 12 MB texture composited each frame.
  Cap the canvas DPR at 2 in BackgroundDrawing.tsx. The drawings are thin line
  art at half opacity, so nothing visible changes. On phones, where it no longer
  follows the scroll, consider not rendering it at all, as the years already do.
- Blended elements over the gradient. Sixteen project titles and the about title
  use exclusion, the tagline overlay, plus the logo. Each one forces the
  compositor to read back the backdrop. This is a design trade-off, so I'd test
  it last: a small-breakpoint rule setting the titles to plain white without a
  blend, behind a flag, so you can feel the difference on the phone.
  - ✅ Use the project color (without darkening) for the project/about titles
    instead of using the blend mode.
- Clip-path and border-radius change every frame on a video. The morph is barely
  legible at phone width, and re-clipping a decoding video each frame is GPU
  work. A CSS flag like the spring's could keep scale and shadow on phones and
  skip the clip and radius writes.

Work that runs on phones for nothing

- ✅ Details fade. The CSS only applies the fade from the inset breakpoint up,
  but DetailsFade.tsx still runs per near project on phones: a rect read, a
  style write and an attribute toggle per frame until the easing converges. Gate
  it with a --details-fade: on property in the same media query, exactly as the
  spring is gated.
- ✅ Project years. The layer is display none below 1200px, yet the component
  still runs an IntersectionObserver over all 16 projects, a scroll listener
  writing an offset per frame, a ResizeObserver on the body, React state updates
  on every crossing, and a Google Fonts stylesheet download. Gate on a CSS flag
  or on the layer having no offsetParent.
- ✅ Spring-on checks. useSpringOn subscribes 16 resize listeners and runs 16
  getComputedStyle calls per resize, and React calls that snapshot on every
  render too. One shared matchMedia listener does the same job.
- ✅ iOS toolbar resize storm. Fixed layers sized with top and bottom insets change
  height whenever Safari's toolbar collapses or expands, which fires window
  resize and the ResizeObservers watching them. Near the top of the page, each
  change of scroll direction reallocates and redraws the canvas, re-measures and
  re-renders the logo, and runs every resize listener. Size the canvas and the
  logo SVG with lvh so they don't follow the toolbar, and have the canvas ignore
  resizes that only change height while it isn't scrolling.

Consolidation, simplification and runtime fallback

Listeners. Today a phone has roughly 7 scroll listeners, 20-plus resize
listeners, about 25 ResizeObservers and about 96 IntersectionObservers, and up
to 6 independent rAF loops per frame. Each loop reads rects and then writes
styles, so the next loop's read forces a style flush after the previous loop's
writes. Two changes fix most of it:

1. One frame scheduler module: a single passive scroll listener, one resize
listener, one rAF per frame, with subscribers registering a read callback and a
write callback. All reads run before any write. (Next up. Its target is now
measured: about 70 layouts per second forced from inside script while
scrolling, after the refs-based rendering moved the path writes into rAF
callbacks ahead of the video motion's measurements. Those should go to near
zero.)
2. ✅ One near-view observer per project. VideoMotion, ScrollSpring and DetailsFade
each observe the same article. Compute it once in ProjectMotion.tsx and pass it
down, cutting 48 observers to 16.

Simplifications with no visual change.

- ✅ The logo recomputes four stretch passes and re-serializes every path on each
  render, even at rest. Memoize the frame on the two progress values and skip
  the entrance stretch once it is at 1, since it's the identity.
- ✅ The rising-line hook rebuilds the waiting and stretched shapes on every
  render. Return the resting glyphs at progress 1 and a memoized waiting shape
  at 0.
- Every useEnhanced call parses the query string three times per render, across
  about 60 instances. Compute the flags once at module scope.
- ✅ For the biggest JS win during the moves, write path d attributes from the
  rAF through refs instead of React state. It removes a React render per frame
  for the logo and titles. Larger change, optional. (Measured: the biggest win
  of the lot; see the learnings below.)

Runtime fallback. Add a small performance-tier store that samples rAF intervals
in a rolling two-second window while scrolling. If the 75th percentile frame
time exceeds about 24 ms for two seconds, set a data-perf="low" attribute on the
page root. It only ever steps down, and it remembers the tier in sessionStorage
so a reload starts low. Components and CSS read it in steps:

1. Stop the details fade, springs and years.
2. Freeze the clip morph and shadow motion, keep the scale.
3. Pause all but the most visible video and switch to the small encodes.
4. Drop blends to normal and remove the drawing.

Two cheap signals to seed the tier: iOS Low Power Mode throttles rAF to 30 fps
and rejects autoplay, so a play() rejection with NotAllowedError is a good hint,
and prefers-reduced-data or navigator.connection.saveData should pick the small
encodes regardless.

Verifying. Safari Web Inspector attached to the phone has a CPU timeline with an
energy impact gauge, which will separate JS from compositing. On the desktop at
phone width, Chrome's layer borders and paint flashing show which of the blends
and fixed layers are forcing full-screen layers.

✅ If you want to act on this, the quickest wins in order are: small encodes
plus a play threshold, gating the details fade and years on phones, capping the
canvas DPR, and handing the logo off to the corner once it arrives.

Learnings from doing the work

Measuring. The Chrome DevTools MCP server (.mcp.json) records real performance
traces: open the homepage, emulate a 390×844×3 mobile viewport with 4× CPU
throttling, start a trace with reload, run a scripted scroll (wait 3.5 s for
the entrance, scroll 1800 px over 4 s, rest 1.5 s), stop the trace to a file
under .chrome-devtools-mcp/. The server's insight summary is about page load
and says nothing useful about animation; the per-frame picture comes from
parsing the trace file. analyze-trace.mjs there gives busy, scripting, style
and paint time per second plus long tasks and layouts forced inside script;
breakdown.mjs gives scripting time by function for the entrance and the scroll
windows. Compare windows of equal length, not whole traces: the dev server's
recompile sometimes delays the reload, shifting where the scroll lands. These
are development-build numbers; React and Turbopack inflate every render, so
proportions are trustworthy, absolute values are not. A production build
(yarn cli build, then yarn cli serve) is the fair measurement and needs the dev
server stopped.

What the traces showed (5 s scroll window, phone size, 4× throttle):

- Before any JavaScript changes: 3.9 s of main-thread work, of which React
  rendering was 2.0 s, the video motion 0.45 s, timeline ticks and other rAF
  work 0.55 s. React rendering was about 40% of the main thread while
  scrolling, because every frame of a title rise or logo move set React state
  and re-rendered and re-serialised the paths.
- Memoizing the motion maths (skipping finished and unstarted phases, caching
  the resting and waiting shapes) cut the pure maths by about half in a Node
  benchmark (0.15 ms to 0.07 ms per logo frame) but was within noise in the
  trace, 3 to 7%. The maths was never the cost; the render was.
- Writing path d attributes from a timeline subscription instead of React
  state: scroll window 3.9 s to 2.8 s of main-thread work (−29%), React work
  2.0 s to 0.2 s (−90%); entrance window −18% overall, the rest of the React
  time there being hydration. Layouts rose from 128 to 319 in the window,
  because the writes now land inside rAF before the video motion reads rects:
  the frame scheduler's job.

Design rules that held up:

- Keep every enhancement behind a CSS custom-property flag (--scroll-spring,
  --details-fade, --years, --video-small) set in the component's own media
  query, read once with the shared useCssFlag hook. Turning a feature off in
  CSS alone leaves its script measuring and writing for nothing; the years and
  the details fade were both doing that on phones.
- The blend-free titles work because the gradient is hsl(h 50% 50%) at every
  stop, so a white exclusion blend over it is exactly hsl(h+180 50% 50%), a
  colour the page can compute and set. Darken only where text sits on white
  (the project details' labels); the about links sit on the gradient and must
  match the title as it is.
- The timeline state only needs to be React state at the ends of a run; the
  frames belong to a subscription. Settling the state when a run leaves its
  start, not only when it arrives, is what keeps the corner handoff
  (data-in-corner) in step with the first frame of the move back out.
- A fixed layer must stay 5 px clear of the window's top and bottom on iOS
  (ios-toolbar-clipping experiment), so sizing it with lvh is out. Instead
  keep the layer on insets and size what's inside it: the canvas with lvh
  inside a clipping wrapper, and the logo SVG with svh since its letters
  overflow it anyway. Resize listeners should ignore height-only changes; the
  toolbar fires one on nearly every scroll.
- Small video encodes: set the video's src from the client where the CSS flag
  says so, rather than editing React's source elements; removing src restores
  them.

Tooling gotchas met on the way:

- Turbopack's persistent dev cache (dist/dev) doesn't track Sass partials
  reached through loadPaths. After editing src/style/_variables.scss, stop the
  server and delete dist/dev, or a new variable fails as "Undefined variable"
  even across restarts. (Now in CLAUDE.md.)
- chrome-devtools-mcp needs Node 22.12 or newer; the shell's default nvm alias
  decides what npx runs it with. The MCP server failing with "Connection
  closed" on startup was this.
- Chrome's media attribute on video source elements isn't a reliable way to
  pick encodes; choose in the client.
