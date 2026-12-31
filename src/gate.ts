import options from './content/gate-options.json';

export interface Gate { style: string; colour: string; width: number; height: number }
export const { styles, colours, width: W, height: H, start } = options;

export const initial: Gate = { style: start.style, colour: start.colour, width: W.start, height: H.start };

const clamp = (v: number, r: typeof W) => Math.round(Math.min(r.max, Math.max(r.min, v)) * 10) / 10;

/** Read a gate from a link such as ?gate=slats-black-4.6x1.8, ignoring anything invalid. */
export function parseGate(text: string | null): Gate | null {
  const m = text?.match(/^([a-z]+)-([a-z]+)-([\d.]+)x([\d.]+)$/);
  if (!m) return null;
  const [, style, colour, w, h] = m;
  if (!styles.some((s) => s.id === style) || !colours.some((c) => c.id === colour)) return null;
  const width = Number(w), height = Number(h);
  if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
  return { style, colour, width: clamp(width, W), height: clamp(height, H) };
}

export const gateCode = (g: Gate) => `${g.style}-${g.colour}-${g.width.toFixed(1)}x${g.height.toFixed(1)}`;

export function gateText(g: Gate) {
  const style = styles.find((s) => s.id === g.style)!.name;
  const colour = colours.find((c) => c.id === g.colour)!.name.toLowerCase();
  return `${style} in ${colour}, ${g.width.toFixed(1)} m wide and ${g.height.toFixed(1)} m high`;
}

/** Front view of the gate, 1 unit = 1 cm, beside a person 1.7 m tall. */
export function drawGate(g: Gate): string {
  const w = g.width * 100, h = g.height * 100, ground = 300;
  const left = 150 + (600 - w) / 2, top = ground - h - 6, bottom = ground - 6;
  const fill = colours.find((c) => c.id === g.colour)!.hex;
  const rect = (x: number, y: number, a: number, b: number) =>
    `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${a.toFixed(1)}" height="${b.toFixed(1)}"/>`;
  const leaf = (x: number, lw: number) => {
    const f = 6, ix = x + f, iw = lw - 2 * f, iy = top + f, ih = h - 2 * f, end = bottom - f;
    let s = rect(x, top, lw, f) + rect(x, bottom - f, lw, f) + rect(x, top, f, h) + rect(x + lw - f, top, f, h);
    const bars = (from: number) => {
      const n = Math.max(3, Math.round(iw / 10)), step = iw / n;
      for (let i = 1; i < n; i++) s += rect(ix + step * i - 1.1, from, 2.2, end - from);
    };
    // Four quarter circles in each cell make the petals.
    const petals = (rows: number, ch: number) => {
      const n = Math.max(2, Math.round(iw / 34)), c = iw / n, rx = c * Math.SQRT1_2, ry = ch * Math.SQRT1_2;
      const r = `${rx.toFixed(1)} ${ry.toFixed(1)} 0 0`, p = (v: number) => v.toFixed(1);
      let d = '';
      for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
        const l = ix + i * c, t = iy + j * ch, q = l + c, b = t + ch;
        d += `M${p(l + rx)} ${p(t)}A${r} 1 ${p(l)} ${p(t + ry)}M${p(q - rx)} ${p(t)}A${r} 0 ${p(q)} ${p(t + ry)}`
          + `M${p(l + rx)} ${p(b)}A${r} 0 ${p(l)} ${p(b - ry)}M${p(q - rx)} ${p(b)}A${r} 1 ${p(q)} ${p(b - ry)}`;
      }
      s += `<path d="${d}" fill="none" stroke="${fill}" stroke-width="2.6"/>`;
      return iy + rows * ch;
    };
    if (g.style === 'slats') {
      const n = Math.max(3, Math.round(ih / 10)), step = ih / n;
      for (let i = 0; i < n; i++) s += rect(ix, iy + step * (i + 0.18), iw, step * 0.64);
    } else if (g.style === 'lattice') {
      const rows = Math.max(1, Math.round(ih / 34)); petals(rows, ih / rows);
    } else if (g.style === 'petal') {
      const cell = iw / Math.max(2, Math.round(iw / 34)), rows = Math.max(1, Math.round((ih * 0.42) / cell));
      const y = petals(rows, cell); s += rect(ix, y, iw, 3); bars(y);
    } else bars(iy);
    return s;
  };
  const half = w / 2 - 1, right = left + w;
  const line = (d: string) => `<path d="${d}" fill="none" stroke="#14171a" stroke-width="2"/>`;
  return `
<rect width="900" height="${ground}" fill="#d9dfe2"/><rect y="${ground}" width="900" height="100" fill="#eef1f1"/>
<g fill="#b4bcc1">${rect(left - 34, ground - h - 22, 34, h + 22)}${rect(right, ground - h - 22, 34, h + 22)}</g>
<g fill="#9ea7ad">${rect(left - 38, ground - h - 28, 42, 7)}${rect(right - 4, ground - h - 28, 42, 7)}</g>
<g fill="${fill}">${leaf(left, half)}${leaf(left + w / 2 + 1, half)}</g>
<g fill="#14171a"><circle cx="58" cy="${ground - 158}" r="12"/><path d="M42 ${ground - 141}h32l5 62h-9l-3 79h-8l-1-72-1 72h-8l-3-79h-9Z"/></g>
${line(`M${left} 316v18M${right} 316v18M${left} 325H${right}`)}
${line(`M${right + 46} ${bottom}h16M${right + 46} ${top}h16M${right + 54} ${top}V${bottom}`)}
<g fill="#14171a" font-family="Mona Sans, sans-serif" font-size="29" font-weight="600">
<text x="${left + w / 2}" y="364" text-anchor="middle">${g.width.toFixed(1)} m</text>
<text x="${right + 66}" y="${(top + bottom) / 2 + 10}">${g.height.toFixed(1)} m</text>
<text x="58" y="364" text-anchor="middle" font-weight="400" font-size="27">1.7 m</text></g>`;
}
