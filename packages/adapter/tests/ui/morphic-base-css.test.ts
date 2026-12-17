// @vitest-environment node
/**
 * Structural guard on morphic-base.css (font family, Jay 2026-12-17).
 *
 *   - « Défaut du site » = no attribute, so no font rule may apply without one;
 *   - Comic Sans is never a fallback (it showed up when the font file was missing);
 *   - the stack reaches headings, buttons and form fields, not only the body;
 *   - code and pre stay monospace.
 */

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const CSS = readFileSync(
  resolve(dirname(fileURLToPath(import.meta.url)), '../../src/ui/morphic-base.css'),
  'utf-8',
).replace(/\/\*[\s\S]*?\*\//g, '');

const rules = [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
  selector: (m[1] ?? '').trim(),
  body: m[2] ?? '',
}));
const fontRules = rules.filter((r) => /font-family|--morphic-font-stack/.test(r.body));

describe('morphic-base.css — font family', () => {
  it('every font rule is behind data-morphic-font-family (no attribute = the site’s own font)', () => {
    expect(fontRules.length).toBeGreaterThan(4);
    for (const r of fontRules) expect(r.selector).toContain('[data-morphic-font-family');
  });

  it('never falls back to Comic Sans', () => {
    expect(CSS).not.toMatch(/comic sans/i);
  });

  it('the chosen stack is applied to headings, buttons and form fields', () => {
    const applied = fontRules.find((r) => r.body.includes('var(--morphic-font-stack)'));
    expect(applied?.selector).toMatch(/h1/);
    expect(applied?.selector).toMatch(/button/);
    expect(applied?.selector).toMatch(/textarea/);
  });

  it('keeps code and pre monospace', () => {
    expect(fontRules.some((r) => /pre/.test(r.selector) && /monospace/.test(r.body))).toBe(true);
  });
});

describe('morphic-base.css — icon fonts', () => {
  it('spares elements that carry an icon-font class (a button with .material-icons keeps its glyphs)', () => {
    const applied = fontRules.find((r) => r.body.includes('var(--morphic-font-stack)'));
    expect(applied?.selector).toMatch(/:not\([\s\S]*icon/);
    expect(applied?.selector).toMatch(/material-symbols/);
  });
});
