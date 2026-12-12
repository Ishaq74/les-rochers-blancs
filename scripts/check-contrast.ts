import fs from 'node:fs';
import path from 'node:path';

const css = fs.readFileSync(path.join(process.cwd(), 'src/styles/starwind.css'), 'utf8');

function block(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`Missing CSS block ${selector}`);
  const open = css.indexOf('{', start);
  let depth = 0;
  for (let index = open; index < css.length; index++) {
    if (css[index] === '{') depth++;
    if (css[index] === '}' && --depth === 0) return css.slice(open, index);
  }
  throw new Error(`Unbalanced CSS block ${selector}`);
}

function value(source: string, variable: string): string {
  const match = new RegExp(`--${variable}:\\s*([^;]+);`).exec(source);
  if (!match) throw new Error(`Missing --${variable}`);
  return match[1].trim();
}

function toRgb(hsl: string): [number, number, number] {
  const match = /hsl\(\s*(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s*\)/.exec(hsl);
  if (!match) throw new Error(`Unsupported color: ${hsl}`);
  const h = Number(match[1]) / 360;
  const s = Number(match[2]) / 100;
  const l = Number(match[3]) / 100;
  const k = (n: number) => (n + h * 12) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255)) as [number, number, number];
}

function luminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(toRgb(a)), luminance(toRgb(b))].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const AAA = 7;
let failed = false;
for (const [theme, source] of [['light', block(':root')], ['dark', block('.dark')]] as const) {
  const pairs: Array<[string, string]> = [
    ['accent', 'accent-foreground'],
    ['cta-secondary', 'cta-secondary-foreground'],
    ['cta-secondary-hover', 'cta-secondary-foreground'],
  ];
  for (const [background, foreground] of pairs) {
    const ratio = contrast(value(source, background), value(source, foreground));
    const ok = ratio >= AAA;
    console.log(`${theme} ${background}/${foreground}: ${ratio.toFixed(2)}:1 ${ok ? 'AAA' : 'FAIL'}`);
    if (!ok) failed = true;
  }
}
if (failed) process.exit(1);
