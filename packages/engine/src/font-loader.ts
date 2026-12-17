/**
 * Font loader — the module brings Atkinson Hyperlegible and OpenDyslexic itself.
 *
 * Why (2026-12-17): the engine used to ship zero font files and left every host
 * to declare the @font-face rules. A host that forgot got the fallback of the
 * stack — `"OpenDyslexic", "Comic Sans MS", Verdana` — and the person saw Comic
 * Sans while the button said OpenDyslexic. The button must work at once.
 *
 * How: the woff2 files (latin subset, SIL OFL 1.1, see `fonts-licenses/`) live in
 * two lazy chunks, loaded the first time the font is chosen (or when a stored
 * choice is restored at start-up). Nothing is added to the start-up bundle. The
 * files are embedded as data URIs so they work under any bundler and any CSP that
 * allows `data:` fonts, with no asset path to configure. `font-display: swap`
 * shows the text immediately and switches when the font is ready.
 *
 * Risk: Standard. Never throws: a failure answers `false` and may be retried.
 */

import type { FontFamily } from './tokens-values.js';

interface FontFiles {
  readonly name: string;
  readonly load: () => Promise<{ default: Readonly<Record<400 | 700, string>> }>;
}

const FILES: Partial<Record<FontFamily, FontFiles>> = {
  atkinson: {
    name: 'Atkinson Hyperlegible',
    load: () => import('./fonts/atkinson-hyperlegible.js'),
  },
  dyslexic: { name: 'OpenDyslexic', load: () => import('./fonts/opendyslexic.js') },
};

const pending = new Map<string, Promise<boolean>>();

/** Decode the embedded data URI to bytes: a binary source is not fetched, so a CSP `font-src` that forbids `data:` does not block it. */
function toBytes(dataUri: string): Uint8Array<ArrayBuffer> {
  const binary = atob(dataUri.slice(dataUri.indexOf(',') + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

const warned = new Set<string>();

async function register(files: FontFiles): Promise<boolean> {
  if (typeof FontFace === 'undefined' || typeof document === 'undefined' || !document.fonts) {
    return false;
  }
  try {
    const data = (await files.load()).default;
    const faces = ([400, 700] as const).map(
      (weight) =>
        new FontFace(files.name, toBytes(data[weight]), {
          weight: String(weight),
          style: 'normal',
          display: 'swap',
        }),
    );
    await Promise.all(faces.map((f) => f.load()));
    for (const f of faces) document.fonts.add(f);
    return true;
  } catch (error) {
    if (!warned.has(files.name)) {
      warned.add(files.name);
      console.warn(`morphic: could not load the ${files.name} font`, error);
    }
    return false;
  }
}

/**
 * Make sure the font behind a family choice is available. Resolves `true` once
 * the font is registered, `false` when the family needs no file (system, serif,
 * site) or the browser cannot load it. Safe to call often: one load per family.
 */
export function loadMorphicFont(family: string): Promise<boolean> {
  const files = FILES[family as FontFamily];
  if (files === undefined) return Promise.resolve(false);
  const known = pending.get(family);
  if (known !== undefined) return known;
  const started = register(files).then((ok) => {
    if (!ok) pending.delete(family); // a failure may be retried
    return ok;
  });
  pending.set(family, started);
  return started;
}

/** Test helper: forget what was loaded. */
export function resetFontLoaderForTests(): void {
  pending.clear();
  warned.clear();
}
