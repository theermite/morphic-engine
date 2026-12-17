# Changelog

Notable changes to the published packages. Dates are publication dates on npm.
Versions before `2.0.0-beta.5` were development snapshots of the rewrite; the history
of the first engine (`@shinkofa/morphic-engine` 1.x) is summarised in
[`docs/Changelog-v1-v2.md`](docs/Changelog-v1-v2.md).

## engine 2.0.0-beta.16 · adapter 2.0.0-beta.6 — prepared 2026-12-17, not yet published

- **Fonts work at once**: the engine now loads Atkinson Hyperlegible and OpenDyslexic
  itself, on demand (when chosen, or when a stored choice is restored), as lazy chunks
  with `font-display: swap`. A host no longer needs any `@font-face`; before, a host
  that forgot got the fallback of the stack (Comic Sans or Verdana). Nothing is added to
  the start-up bundle (about +0.5 kB gzip); the two fonts weigh 35 kB and 237 kB gzip,
  downloaded only if chosen. Fonts are licensed SIL OFL 1.1 (`fonts-licenses/`).
- **« Site default » choice** (`'site'`) on theme, motion, contrast and font family: the
  module removes every rule it owns on that axis and the host site renders as built.
  `Système` / `Auto` keep following the visitor's system. While nothing is chosen, motion
  and contrast still follow the system preferences; the font is left to the site.
  Stored and restored on reload. New label keys: `fontFamily.site`, `theme.site`,
  `motion.site`, `contrast.site`.
- The font stack now reaches headings, buttons and form fields (not only `body`), and
  Comic Sans is no longer a fallback.
- The adapter now requires engine `^2.0.0-beta.16` (it imports `loadMorphicFont` and sends the `site` choice): publish the engine first.
- Behaviour change: with no stored choice, `morphicInit()` sets no font family any more
  (it used to force `system`). `setTheme`, `setMotion`, `setContrast`, `setFontFamily`
  may return `'site'`.

## engine 2.0.0-beta.15 · adapter 2.0.0-beta.5 · wasm-core 2.0.0-alpha.1 — 2026-10-12

- Documentation only: package READMEs aligned with the actual API, licences and
  publication status, so the pages on npm match the code. No change in behaviour.

## engine 2.0.0-beta.14 · adapter 2.0.0-beta.4 — 2026-10-11

- **Redesigned `<MorphicButton>` panel**: four collapsible categories (View, Text,
  Reading, Energy), each with a summary of what differs from the defaults; segmented
  choices with a check mark (readable without perceiving colour); theme tiles with a
  colour swatch; fonts shown in their own typeface; sizes shown as growing letters; a
  round trigger with a dot when the page is adapted.
- The panel follows the chosen theme (light, dark, sepia, high contrast, or the system
  before any choice) and is isolated from the host page's generic button styles.
- The "More adaptations" fold is removed: every setting lives in its category. The WAI
  symbols row only appears on pages that mark elements for symbols.
- **Pomodoro is visible**: phase and time left in the panel, and a 4 px progress strip
  at the top of the screen (was 1 px), turned on automatically without replacing a
  strip the host already configured.
- **Recovery mode is a warm dark**: dark theme plus a warm veil (`morphic.css`), marked
  on `<html>` with `data-morphic-recovery` and restored after a reload.
- Reading focus no longer rewrites subtrees marked `data-morphic-skip` (the panel), so
  a UI framework keeps owning its text nodes.
- The adapter now requires the engine `^2.0.0-beta.14`.

## engine 2.0.0-beta.13 · adapter 2.0.0-beta.3 — 2026-10-11

- **Lighter in the browser**: both packages declare `sideEffects`, and the setting
  modules no longer import the profile-validation code. Measured on a test page: from
  83 KB to 60 KB gzipped for the adapter alone, validation code absent.

## engine 2.0.0-beta.10 → beta.12 — 2026-09-03 / 2026-09-04

- Storage goes through a single guarded access point, enforced by tests and by a
  compile-time rule; a storage that refuses access is distinguished from an absent one.
- Pomodoro strip: measured colour palettes for light and dark backgrounds, opaque rail.

## engine 2.0.0-beta.7 → beta.9 · adapter 2.0.0-beta.2 — 2026-08-30

- First versions published under the `@theermite` scope on npm.
- The engine is dual licensed AGPL-3.0-or-later OR MPL-2.0 (from beta.8).
- Prototype-pollution gaps closed in stored-preference reading (independent review).
- `<MorphicSuggestions>`: suggests adaptations from a holistic profile supplied by the
  host; nothing is applied without a click.

## engine 2.0.0-beta.5 / beta.6 · adapter 2.0.0-beta.1 — 2026-05-25 / 2026-06-13

- First public betas of the rewritten, framework-agnostic engine; React adapter with
  the `./ui` subpath and `<MorphicButton>`.
