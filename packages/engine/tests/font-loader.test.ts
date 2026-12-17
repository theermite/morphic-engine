/**
 * font-loader — the module loads Atkinson Hyperlegible and OpenDyslexic itself,
 * on demand, so the choice works on any site without an @font-face of its own.
 *
 * Root cause (2026-12-17): the engine shipped zero font binaries; a site that did
 * not declare the faces got `"OpenDyslexic", "Comic Sans MS", Verdana`.
 *
 * Risk: Standard.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setFontFamily } from '../src/font-family.js';
import { loadMorphicFont, resetFontLoaderForTests } from '../src/font-loader.js';
import { MORPHIC_STORAGE_KEY, morphicInit } from '../src/init.js';

interface FakeFace {
  family: string;
  source: Uint8Array;
  descriptors: Record<string, string>;
  load: () => Promise<FakeFace>;
}

let added: FakeFace[];

beforeEach(() => {
  added = [];
  resetFontLoaderForTests();
  localStorage.clear();
  document.documentElement.removeAttribute('data-morphic-font-family');
  vi.stubGlobal(
    'FontFace',
    class {
      family: string;
      source: Uint8Array;
      descriptors: Record<string, string>;
      constructor(family: string, source: Uint8Array, descriptors: Record<string, string>) {
        this.family = family;
        this.source = source;
        this.descriptors = descriptors;
      }
      load() {
        return Promise.resolve(this);
      }
    },
  );
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { add: (f: FakeFace) => added.push(f) },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, 'fonts');
});

describe('loadMorphicFont', () => {
  it('registers OpenDyslexic regular and bold with font-display swap', async () => {
    await expect(loadMorphicFont('dyslexic')).resolves.toBe(true);
    expect(added.map((f) => [f.family, f.descriptors.weight])).toEqual([
      ['OpenDyslexic', '400'],
      ['OpenDyslexic', '700'],
    ]);
    for (const f of added) {
      expect(f.descriptors.display).toBe('swap');
      // Bytes, not a data URL: a CSP font-src that forbids data: must not block it.
      expect(f.source).toBeInstanceOf(Uint8Array);
      expect(f.source.length).toBeGreaterThan(1000);
    }
  });

  it('registers Atkinson Hyperlegible regular and bold', async () => {
    await loadMorphicFont('atkinson');
    expect(added.map((f) => [f.family, f.descriptors.weight])).toEqual([
      ['Atkinson Hyperlegible', '400'],
      ['Atkinson Hyperlegible', '700'],
    ]);
  });

  it('embedded files really are woff2 (magic number "wOF2")', async () => {
    await loadMorphicFont('dyslexic');
    const head = Buffer.from(added[0]?.source.subarray(0, 4) ?? []).toString('latin1');
    expect(head).toBe('wOF2');
  });

  it('loads each family once, however many times it is asked', async () => {
    await Promise.all([loadMorphicFont('dyslexic'), loadMorphicFont('dyslexic')]);
    await loadMorphicFont('dyslexic');
    expect(added).toHaveLength(2);
  });

  it.each([
    'system',
    'serif',
    'site',
  ] as const)('%s needs no file: nothing is loaded', async (f) => {
    await expect(loadMorphicFont(f)).resolves.toBe(false);
    expect(added).toHaveLength(0);
  });

  it('answers false (never throws) when the browser has no FontFace', async () => {
    vi.stubGlobal('FontFace', undefined);
    await expect(loadMorphicFont('atkinson')).resolves.toBe(false);
  });

  it('answers false and allows a retry when the font fails to load', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal(
      'FontFace',
      class {
        load() {
          return Promise.reject(new Error('decode failed'));
        }
      },
    );
    await expect(loadMorphicFont('atkinson')).resolves.toBe(false);
    expect(warn).toHaveBeenCalled();
    vi.stubGlobal(
      'FontFace',
      class {
        family = 'x';
        source = '';
        descriptors = {};
        load() {
          return Promise.resolve(this);
        }
      },
    );
    await expect(loadMorphicFont('atkinson')).resolves.toBe(true);
  });
});

describe('wiring', () => {
  it('choosing OpenDyslexic loads it at once', async () => {
    setFontFamily('dyslexic');
    await vi.waitFor(() => expect(added).toHaveLength(2));
  });

  it('a stored OpenDyslexic choice is loaded at start-up (morphicInit)', async () => {
    localStorage.setItem(MORPHIC_STORAGE_KEY, JSON.stringify({ fontFamily: 'atkinson' }));
    morphicInit();
    await vi.waitFor(() => expect(added).toHaveLength(2));
  });

  it('serif / system / site load nothing', async () => {
    setFontFamily('serif');
    setFontFamily('system');
    setFontFamily('site');
    await new Promise((r) => setTimeout(r, 20));
    expect(added).toHaveLength(0);
  });
});
