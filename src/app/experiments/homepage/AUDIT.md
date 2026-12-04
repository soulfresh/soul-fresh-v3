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
write callback. All reads run before any write.
2. ✅ One near-view observer per project. VideoMotion, ScrollSpring and DetailsFade
each observe the same article. Compute it once in ProjectMotion.tsx and pass it
down, cutting 48 observers to 16.

Simplifications with no visual change.

- The logo recomputes four stretch passes and re-serializes every path on each
  render, even at rest. Memoize the frame on the two progress values and skip
  the entrance stretch once it is at 1, since it's the identity.
- The rising-line hook rebuilds the waiting and stretched shapes on every
  render. Return the resting glyphs at progress 1 and a memoized waiting shape
  at 0.
- Every useEnhanced call parses the query string three times per render, across
  about 60 instances. Compute the flags once at module scope.
- For the biggest JS win during the moves, write path d attributes from the rAF
  through refs instead of React state. It removes a React render per frame for
  the logo and titles. Larger change, optional.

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
