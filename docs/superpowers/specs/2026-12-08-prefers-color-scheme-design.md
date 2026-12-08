# Follow `prefers-color-scheme` without JavaScript

## Goal

Without JavaScript, the homepage colours itself with the Dark theme when the
visitor's system prefers dark, and with the Default theme otherwise. With
JavaScript, the system preference is ignored: the page shows the theme the
visitor last chose with the switch, or Default. Forced colours are already
handled and are unchanged.

## Design

The theme is picked by the page element's `data-brightness` attribute
(`BRIGHTNESS_ATTRIBUTE`, `src/components/homepage/choices.ts`), which
`BrightnessStyles` matches with `html:has([data-brightness="…"])` rules that
set the colouring's custom properties. The gradient, drawings and years all
read those properties, so nothing about their rendering changes.

### Sentinel value

- `choices.ts` exports `SYSTEM_THEME = "System"`, a value that is not in
  `THEMES`: it means no choice has been made and no script has run.
- `src/app/page.tsx` renders `data-brightness="System"` instead of
  `DEFAULT_THEME`.

### Pre-paint script

- `StoredChoiceScript` gains a `fallback` prop. If the stored value is one
  of `values` it sets the attribute to it; otherwise it sets the attribute
  to `fallback`. The page passes `DEFAULT_THEME`.
- So whenever scripts run, the attribute is a real theme before first
  paint, and the media rule below never matches. The dev panel's No JS mode
  (`?js=off`) already makes the script return early, so it shows the
  no-JavaScript look, following the system.

### Styles

In `BrightnessStyles`:

- The Default preset's rule also matches `[data-brightness="System"]`, so a
  light or absent preference shows Default.
- A new rule, `@media (prefers-color-scheme: dark)`, applies the Dark
  preset's `brightnessVars` to `html:has([data-brightness="System"])`.
- No `color-scheme` property is set (considered and declined).

### Unchanged

- `ThemeSwitch` already treats an unknown attribute value as Default and is
  hidden until enhanced. `suppressHydrationWarning` on the page element
  already covers the script's change to the attribute.
- `HueStyles`, the gradient, the drawings and the forced-colours rules.

## Verification

- `yarn cli lint`.
- In the dev server with `?js=off`, emulate `prefers-color-scheme: dark`:
  the page shows the Dark theme; emulate light: Default.
- With scripts on: a stored choice and the switch behave as before, and the
  emulated preference has no effect.
