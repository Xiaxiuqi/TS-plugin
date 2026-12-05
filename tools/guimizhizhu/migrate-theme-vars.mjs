// One-off migration: rewrite hard-coded colors in module CSS to unified theme variables.
// Run: node tools/guimizhizhu/migrate-theme-vars.mjs [--dry]
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const postcss = require('postcss');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../public/guimizhizhu_ui');
const DRY = process.argv.includes('--dry');

function parseColor(value) {
  const v = value.trim().toLowerCase();
  let m = v.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length <= 4) h = [...h].map(c => c + c).join('');
    const n = [0, 2, 4, 6].map(i => parseInt(h.slice(i, i + 2) || 'ff', 16));
    return { r: n[0], g: n[1], b: n[2], a: n[3] / 255 };
  }
  m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/);
  if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4] };
  if (v === 'white' || v === '#fff') return { r: 255, g: 255, b: 255, a: 1 };
  if (v === 'black') return { r: 0, g: 0, b: 0, a: 1 };
  return null;
}
const lum = ({ r, g, b }) => [r, g, b].map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; })
  .reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
const chroma = ({ r, g, b }) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
function hue({ r, g, b }) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (!d) return 0;
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return h * 60;
}
function hueVar(c) {
  const h = hue(c);
  if (h < 18 || h >= 330) return '--cl-danger';
  if (h < 70) return '--cl-brass';
  if (h < 195) return '--cl-sage';
  if (h < 255) return '--cl-info';
  return '--cl-arcane';
}
const withAlpha = (name, a) => a >= 0.98 ? `var(${name})` : `color-mix(in srgb, var(${name}) ${Math.max(1, Math.round(a * 100))}%, transparent)`;
// Warm pastels (wheat, parchment) are the dark skin's body text, not accents.
const saturated = c => {
  const k = chroma(c), h = hue(c);
  if (lum(c) > 0.5 && k < 0.32 && h >= 20 && h <= 65) return false;
  return k >= 0.16;
};

// "depth" measures distance from the file's own page color: 0 = page, 1 = opposite pole.
let LIGHT_FILE = false;
const depth = c => LIGHT_FILE ? 1 - lum(c) : lum(c);
function textColor(c, onFill) {
  if (saturated(c)) return withAlpha(hueVar(c), c.a);
  const d = depth(c);
  if (onFill || d < 0.06) return withAlpha('--cl-ink', c.a);
  if (d > 0.5) return withAlpha('--cl-text', c.a);
  if (d > 0.22) return withAlpha('--cl-text-soft', c.a);
  return withAlpha('--cl-text-faint', c.a);
}
function surfaceColor(c, field) {
  // Deep tinted fills (dark green/blue/brown panels) become a tint over the panel ink.
  if (saturated(c) && lum(c) < 0.08 && c.a >= 0.5) return `color-mix(in srgb, var(${hueVar(c)}) ${Math.round(18 * c.a)}%, var(--cl-ink-2))`;
  if (saturated(c)) return withAlpha(hueVar(c), c.a);
  const d = depth(c);
  if (d > 0.35) return withAlpha('--cl-text', c.a); // veils/highlights of the opposite pole
  if (field) return withAlpha('--cl-field', c.a);
  if (c.a < 0.7) return withAlpha(d < 0.012 ? '--cl-ink' : '--cl-ink-3', c.a);
  if (d < 0.012) return withAlpha('--cl-ink', c.a);
  if (d < 0.025) return withAlpha('--cl-ink-2', c.a);
  return withAlpha('--cl-ink-3', c.a);
}
function lineColor(c) {
  if (saturated(c) && lum(c) < 0.08) return withAlpha('--cl-line-strong', Math.max(c.a, 0.6));
  if (saturated(c)) return withAlpha(hueVar(c), c.a);
  const d = depth(c);
  if (d > 0.35) return c.a >= 0.6 ? 'var(--cl-line-strong)' : withAlpha('--cl-text', c.a);
  return withAlpha(d < 0.05 ? '--cl-line' : '--cl-line-strong', c.a);
}
function glowColor(c) {
  if (!saturated(c) && lum(c) < 0.05) return null; // plain dark shadows work on both themes
  if (!saturated(c) && LIGHT_FILE) return null;
  return saturated(c) ? withAlpha(hueVar(c), c.a) : withAlpha('--cl-text', c.a);
}

// Module variable groups follow their name, not their (theme-specific) value.
function customProp(prop, c) {
  const n = prop.toLowerCase();
  if (/shadow/.test(n)) return null;
  if (/(border|line|edge|divider|rule)/.test(n)) return lineColor(c);
  if (/(muted|soft|subtle|dim|faint|secondary)/.test(n) && !/(bg|panel)/.test(n)) return withAlpha('--cl-text-soft', c.a);
  if (/(text|fg|font)/.test(n)) return withAlpha('--cl-text', c.a);
  if (saturated(c) && !/(bg|panel|surface|paper|card|base|back)/.test(n)) return withAlpha(hueVar(c), c.a);
  if (/(field|input)/.test(n)) return withAlpha('--cl-field', c.a);
  if (/(^|-)(bg|panel|surface|paper|card|base|back)/.test(n)) {
    if (saturated(c)) return withAlpha(hueVar(c), c.a);
    return withAlpha(/(soft|2|alt|raised|panel|card)/.test(n) ? '--cl-ink-2' : /(3|hover|strong)/.test(n) ? '--cl-ink-3' : '--cl-ink', c.a);
  }
  if (/(border|line|edge|divider|rule)/.test(n)) return lineColor(c);
  if (/(muted|soft|subtle|dim|faint|secondary)/.test(n)) return withAlpha('--cl-text-soft', c.a);
  if (/(text|fg|font)/.test(n)) return withAlpha('--cl-text', c.a);
  if (/(gold|brass|bronze|accent|primary)/.test(n)) return withAlpha('--cl-brass', c.a);
  return lum(c) > 0.3 || saturated(c) ? textColor(c, false) : surfaceColor(c, false);
}

const COLOR = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\b(?:white|black)\b/g;
const FALLBACK = /var\(--SmartTheme[A-Za-z]+\s*,\s*([^()]*(?:\([^()]*\)[^()]*)*)\)/g;
function rewrite(value, fn) {
  let next = value.replace(FALLBACK, (_, fallback) => fallback.trim());
  next = next.replace(COLOR, token => { const c = parseColor(token); return (c && fn(c)) || token; });
  return next === value ? null : next;
}

function files() {
  const dir = join(ROOT, 'modules');
  const list = readdirSync(dir).filter(name => statSync(join(dir, name)).isDirectory())
    .map(name => join(dir, name, 'style.css')).filter(path => { try { return statSync(path).isFile(); } catch { return false; } });
  return list;
}

const SPECIAL = /rarity-|tier-|text-gradient|anim-pulse/;
let total = 0, removed = 0;
for (const file of files()) {
  const original = readFileSync(file, 'utf8');
  const root = postcss.parse(original);
  const isOriginal = false;
  const fills = [];
  root.walkDecls(/^background(-color)?$/, d => d.parent.selector && !/data-theme=/.test(d.parent.selector) && (d.value.match(COLOR) || []).forEach(t => {
    const c = parseColor(t); if (c && c.a > 0.8 && !saturated(c)) fills.push(lum(c));
  }));
  fills.sort((a, b) => a - b);
  LIGHT_FILE = false; // every module stylesheet was authored dark-first
  let count = 0;
  root.walkRules(rule => {
    // Per-module theme branches are obsolete: every color now follows :root[data-crypt-lord-theme].
    if (!isOriginal && rule.selectors.some(sel => /\[data-theme=/.test(sel))) { rule.remove(); removed++; return; }
    if (rule.selectors.some(sel => SPECIAL.test(sel))) return;
    if (rule.nodes.some(d => d.type === 'decl' && /background-clip/.test(d.prop) && /text/.test(d.value))) return;
    const field = rule.selectors.some(sel => /(^|[\s>+~(,])(input|select|textarea)\b/.test(sel) && !/button/.test(sel));
    const fillDecl = rule.nodes.find(d => d.type === 'decl' && /^background(-color)?$/.test(d.prop));
    const fill = fillDecl && parseColor((fillDecl.value.match(COLOR) || [])[0] || '');
    const onFill = !!(fill && fill.a > 0.6 && saturated(fill));
    rule.walkDecls(decl => {
      let value = null;
      const p = decl.prop;
      if (/^--/.test(p)) {
        if (isOriginal) return;
        const raw = decl.value.replace(FALLBACK, (_, fallback) => fallback.trim());
        const c = parseColor(raw);
        if (!c) return;
        value = customProp(p, c);
        if (value === `var(${p})`) { decl.remove(); count++; return; }
      }
      else if (/^(color|-webkit-text-fill-color|caret-color|fill|stroke|accent-color|text-decoration-color)$/.test(p)) value = rewrite(decl.value, c => textColor(c, onFill));
      else if (/^background(-color|-image)?$/.test(p) && !/url\(/.test(decl.value)) value = rewrite(decl.value, c => surfaceColor(c, field));
      else if (/^(border(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-color)?|outline(-color)?|column-rule(-color)?)$/.test(p)) value = rewrite(decl.value, lineColor);
      else if (/^(box-shadow|text-shadow|filter)$/.test(p)) value = rewrite(decl.value, glowColor);
      if (value && value !== decl.value) { decl.value = value; count++; }
    });
  });
  total += count;
  const out = root.toString();
  if (out !== original) {
    if (!DRY) writeFileSync(file, out);
    console.log(`${file.replace(ROOT, '')}: ${count}${LIGHT_FILE ? ' (light source)' : ''}`);
  }
}
console.log(`total ${total}, theme branches removed ${removed}`);
