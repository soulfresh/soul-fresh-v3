# About link in the homepage's top-right corner

## Goal

A single "About" link, fixed in the top-right corner of the homepage from
the first screen on, that jumps to the existing About section at the bottom
of the page. It mirrors the corner logo in the top-left.

## Design

- **Component**: `src/components/homepage/AboutNav.tsx`, a server component
  rendering `<nav aria-label="Site"><a href="#about">About</a></nav>`. The
  page renders it inside the page wrapper as a sibling of `HomepageHeader`,
  so it inherits the chosen header preset's custom properties.
- **Position**: `position: fixed`, `top` and `right` at `--corner-margin`,
  the same distance the corner logo keeps from the window's top-left, so the
  two corners match on every preset. `z-index: 1`, as the corner header.
- **Appearance**: Raleway (`$f-body`), `$f-m`, letter-spacing as the About
  section's text. Colour and blend follow the logo: `color:
  var(--logo-fill, #111)` and `mix-blend-mode: var(--logo-blend, normal)`,
  so on presets that blend the logo with the gradient the link does too.
  Underline on hover and keyboard focus only, with the About section's
  darken-fast, lighten-slow transition under `prefers-reduced-motion:
  no-preference`.
- **Target**: `id="about"` on the homepage's about wrapper
  (`styles.about` in `page.tsx`), with `scroll-margin-top` of
  `--corner-margin` plus `--corner-height`, so the section clears the fixed
  header.
- **Scrolling**: `scroll-behavior: smooth` on `html`, only under
  `prefers-reduced-motion: no-preference`, in `globals.scss`.

## Rules kept

- Server-rendered, complete without JavaScript; no JS at all.
- Layout from CSS custom properties, no measurement.
- Motion (smooth scroll, colour transition) is an enhancement that reduced
  motion turns off.

## Verification

`yarn cli lint`, then the dev server with JavaScript on and off: the link
sits level with the corner logo, reads over the gradient on a blended and
an unblended preset, and jumps to the About section.
