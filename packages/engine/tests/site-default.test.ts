/**
 * « Défaut du site » — a fifth choice on theme / motion / contrast / font family.
 *
 * Meaning: the module removes every rule it owns on that axis and lets the host
 * site render as it was built. It is NOT « follow the system » (that stays `auto`
 * / `system`). Safety rule kept: while the person has chosen NOTHING, motion and
 * contrast still follow the system preferences (reduced motion can be a health need).
 *
 * Risk: Standard.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getContrast, setContrast } from '../src/contrast.js';
import { getFontFamily, setFontFamily } from '../src/font-family.js';
import { MORPHIC_STORAGE_KEY, morphicInit } from '../src/init.js';
import { getMotion, setMotion } from '../src/motion.js';
import { getTheme, setTheme } from '../src/theme.js';

const root = () => document.documentElement;
const AXES = ['theme', 'motion', 'contrast', 'font-family'] as const;

function resetDom(): void {
  for (const a of AXES) {
    root().removeAttribute(`data-morphic-${a}`);
    root().style.removeProperty(`--morphic-${a}`);
  }
  localStorage.clear();
}

function mockMedia(matching: readonly string[]): void {
  vi.stubGlobal(
    'matchMedia',
    (q: string) =>
      ({
        matches: matching.some((m) => q.includes(m)),
        media: q,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );
}

beforeEach(() => {
  resetDom();
  vi.unstubAllGlobals();
});
afterEach(() => {
  resetDom();
  vi.unstubAllGlobals();
});

describe('setX("site") removes what the module imposed', () => {
  it.each([
    ['theme', () => setTheme('dark'), () => setTheme('site')],
    ['motion', () => setMotion('none'), () => setMotion('site')],
    ['contrast', () => setContrast('more'), () => setContrast('site')],
    ['font-family', () => setFontFamily('serif'), () => setFontFamily('site')],
  ] as const)('%s: attribute and CSS variable are gone', (axis, before, site) => {
    before();
    expect(root().getAttribute(`data-morphic-${axis}`)).not.toBeNull();
    const returned = site();
    expect(returned).toBe('site');
    expect(root().getAttribute(`data-morphic-${axis}`)).toBeNull();
    expect(root().style.getPropertyValue(`--morphic-${axis}`)).toBe('');
  });

  it('persists the choice, so a reload finds « Défaut du site » again', () => {
    setTheme('site');
    setMotion('site');
    setContrast('site');
    setFontFamily('site');
    expect(getTheme()).toBe('site');
    expect(getMotion()).toBe('site');
    expect(getContrast()).toBe('site');
    expect(getFontFamily()).toBe('site');
  });

  it('keeps the other axes of the stored preferences', () => {
    setTheme('dark');
    setFontFamily('site');
    expect(JSON.parse(localStorage.getItem(MORPHIC_STORAGE_KEY) ?? '{}')).toMatchObject({
      theme: 'dark',
      fontFamily: 'site',
    });
  });
});

describe('morphicInit with a stored « site » choice', () => {
  it.each([
    ['theme', 'theme'],
    ['motion', 'motion'],
    ['contrast', 'contrast'],
    ['fontFamily', 'font-family'],
  ] as const)('%s = site: sets no attribute even when the system asks for something', (key, axis) => {
    mockMedia(['dark', 'reduce', 'contrast: more']);
    localStorage.setItem(MORPHIC_STORAGE_KEY, JSON.stringify({ [key]: 'site' }));
    morphicInit();
    expect(root().getAttribute(`data-morphic-${axis}`)).toBeNull();
    expect(root().style.getPropertyValue(`--morphic-${axis}`)).toBe('');
  });
});

describe('safety: nothing chosen yet → the system preferences still apply', () => {
  it('reduced motion requested by the system is applied', () => {
    mockMedia(['prefers-reduced-motion: reduce']);
    morphicInit();
    expect(root().getAttribute('data-morphic-motion')).toBe('reduced');
  });

  it('more contrast requested by the system is applied', () => {
    mockMedia(['prefers-contrast: more']);
    morphicInit();
    expect(root().getAttribute('data-morphic-contrast')).toBe('more');
  });

  it('the font is left to the site (no family imposed) until the person picks one', () => {
    morphicInit();
    expect(root().getAttribute('data-morphic-font-family')).toBeNull();
  });
});

describe('« site » never leaks into the other choices', () => {
  it('an unknown value is still refused', () => {
    expect(() => setTheme('sites' as never)).toThrow(TypeError);
    expect(() => setFontFamily('Site' as never)).toThrow(TypeError);
  });
});
