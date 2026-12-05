// Generates shared/light-theme.generated.css from every module stylesheet.
// Module CSS was authored for dark surfaces with hard-coded colors; this emits
// light-theme overrides that keep each color's hue but flip its lightness.
// Run: node tools/guimizhizhu/build-light-theme.mjs
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const postcss = require('postcss');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../public/guimizhizhu_ui');
const PREFIX = ':root[data-crypt-lord-theme="light"]';
// Modules that already ship a correct light variant.
const SKIP = new Set(['action-options', 'native-floor-status-bar', 'danmaku', 'response-inspector']);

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
  if (v === 'white') return { r: 255, g: 255, b: 255, a: 1 };
  if (v === 'black') return { r: 0, g: 0, b: 0, a: 1 };
  return null;
}
const lum = ({ r, g, b }) => [r, g, b].map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; })
  .reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
function toHsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}
const hsl = (h, s, l, a = 1) => a < 1 ? `hsl(${h.toFixed(0)} ${(s * 100).toFixed(0)}% ${(l * 100).toFixed(0)}% / ${+a.toFixed(3)})`
  : `hsl(${h.toFixed(0)} ${(s * 100).toFixed(0)}% ${(l * 100).toFixed(0)}%)`;

// Light text on dark -> same hue, dark enough for >= 4.5:1 on the warm paper ink.
function flipText(c) {
  if (c.a < 0.35 || lum(c) < 0.3) return null;
  const { h, s } = toHsl(c);
  const sat = s < 0.12 ? s : Math.min(s, 0.55);
  return hsl(h, sat, s < 0.12 ? 0.3 : 0.3, c.a < 1 ? Math.max(c.a, 0.85) : 1);
}
// Dark surfaces -> light paper surfaces that keep a hint of the hue.
function flipSurface(c) {
  if (lum(c) > 0.2) return null;
  const { h, s } = toHsl(c);
  if (c.a < 0.5) return `rgba(60, 45, 20, ${+(Math.min(c.a, 0.5) * 0.25).toFixed(3)})`;
  return hsl(h, Math.min(s, 0.25), 0.93 - Math.min(0.06, lum(c) * 0.5), c.a);
}
function flipBorder(c) {
  if (lum(c) > 0.12 || c.a < 0.35) return null;
  const { h, s } = toHsl(c);
  return hsl(h, Math.min(s, 0.2), 0.78, c.a);
}

const COLOR = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g;
function rewrite(value, fn) {
  // Colors inside var() fallbacks belong to the host theme; leave them alone.
  if (/var\(/.test(value)) return null;
  let changed = false;
  const next = value.replace(COLOR, token => {
    const c = parseColor(token); const out = c && fn(c);
    if (out) { changed = true; return out; }
    return token;
  });
  return changed ? next : null;
}

function files() {
  const dir = join(ROOT, 'modules');
  return readdirSync(dir).filter(name => !SKIP.has(name) && statSync(join(dir, name)).isDirectory())
    .map(name => join(dir, name, 'style.css')).filter(path => { try { return statSync(path).isFile(); } catch { return false; } });
}

const out = postcss.root();
let rules = 0;
for (const file of files()) {
  postcss.parse(readFileSync(file, 'utf8')).walkRules(rule => {
    if (rule.parent?.type === 'atrule' && /keyframes/i.test(rule.parent.name)) return;
    if (rule.selectors.some(sel => /data-theme="light"|data-crypt-lord-theme/.test(sel))) return;
    // Window roots are skinned by unified-theme.css; only their descendants need flipping.
    const rootOnly = rule.selectors.every(sel => /^\.(crypt-lord-[a-z-]+|wb-profiles)$/.test(sel.trim()));
    const decls = [];
    const clipText = rule.nodes.some(d => d.type === 'decl' && /background-clip/.test(d.prop) && /text/.test(d.value));
    // A light text color sitting on its own saturated fill (badges, primary buttons) stays as is.
    const ownFill = rule.nodes.find(d => d.type === 'decl' && /^background(-color)?$/.test(d.prop));
    const fill = ownFill && parseColor((ownFill.value.match(COLOR) || [])[0] || '');
    const solidFill = fill && fill.a > 0.6 && lum(fill) > 0.12;
    rule.walkDecls(decl => {
      let value = null;
      if (/^(color|-webkit-text-fill-color|caret-color)$/.test(decl.prop) && !clipText && !solidFill) value = rewrite(decl.value, flipText);
      else if (/^background(-color)?$/.test(decl.prop) && !/url\(/.test(decl.value) && !rootOnly) value = rewrite(decl.value, flipSurface);
      else if (/^border(-(top|right|bottom|left))?(-color)?$|^outline-color$/.test(decl.prop)) value = rewrite(decl.value, flipBorder);
      else if (/^--/.test(decl.prop)) {
        const c = parseColor(decl.value);
        if (c) value = lum(c) > 0.3 ? flipText(c) : flipSurface(c);
      }
      if (value) decls.push(postcss.decl({ prop: decl.prop, value, important: decl.important }));
    });
    if (!decls.length) return;
    const selector = rule.selectors.map(sel => sel.startsWith(':root') ? sel.replace(/^:root/, PREFIX) : `${PREFIX} ${sel}`).join(',\n');
    let target = postcss.rule({ selector, nodes: decls });
    if (rule.parent?.type === 'atrule') target = postcss.atRule({ name: rule.parent.name, params: rule.parent.params, nodes: [target] });
    out.append(target); rules++;
  });
}
const header = '/* Generated by tools/guimizhizhu/build-light-theme.mjs. Do not edit by hand. */\n';
writeFileSync(join(ROOT, 'shared/light-theme.generated.css'), header + out.toString() + '\n');
console.log(`light theme: ${rules} rules`);
