// Shared movement: header, picture and heading reveals and the glass lens.
const root = document.documentElement;
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Run once, the first time each element comes into view. */
export function onView(items: Iterable<Element>, run: (el: Element) => void, margin = '0px 0px -12% 0px') {
  const io = new IntersectionObserver((list) => {
    for (const e of list) if (e.isIntersecting) { io.unobserve(e.target); run(e.target); }
  }, { rootMargin: margin });
  for (const el of items) io.observe(el);
}

export interface View { /** How far the top of the section has passed the top of the screen, in px */ y: number; height: number; screen: number }
interface Tracked { el: HTMLElement; run: (v: View) => void; measure?: () => void; top: number; height: number; idle: boolean }
const tracked: Tracked[] = [];
let queued = false;
const measureAll = () => {
  for (const t of tracked) { const r = t.el.getBoundingClientRect(); t.top = r.top + scrollY; t.height = r.height; t.measure?.(); }
  ask();
};
// If scrolling runs slowly on this device, switch the costly effects off for the rest of the visit.
// While the page moves, every screen frame is timed, so a slow finger is not taken for a slow device.
let timing = false, moved = 0, before = 0, seen = 0, late = 0;
function pace(now: number) {
  if (root.classList.contains('lite') || now - moved > 100) { timing = false; before = 0; return; }
  if (before) { seen++; if (now - before > 26) late++; }
  before = now;
  if (seen >= 40) {
    if (late / seen > .3) {
      root.classList.add('lite');
      try { sessionStorage.setItem('lite', '1'); } catch { /* private mode: only this page stays light */ }
    }
    seen = late = 0;
  }
  requestAnimationFrame(pace);
}
addEventListener('scroll', () => { moved = performance.now(); if (!timing) { timing = true; requestAnimationFrame(pace); } }, { passive: true });
function frame() {
  queued = false;
  const y = scrollY, screen = innerHeight;
  for (const t of tracked) {
    const near = t.top < y + screen * 1.5 && t.top + t.height > y - screen * .5;
    // One last run after leaving, so nothing is left half way.
    if (near || !t.idle) t.run({ y: y - t.top, height: t.height, screen });
    t.idle = !near;
  }
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };

/** Follow a section while it is near the screen. Positions are measured once, not on every scroll. */
export function track(el: HTMLElement, run: (v: View) => void, measure?: () => void) {
  if (!tracked.length) {
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', measureAll);
    new ResizeObserver(measureAll).observe(document.body);
  }
  tracked.push({ el, run, measure, top: 0, height: 0, idle: false });
  measureAll();
}

function splitWords(el: HTMLElement) {
  let i = 0;
  const walk = (node: Node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType !== Node.TEXT_NODE) { walk(child); continue; }
      const parts = (child.textContent ?? '').split(/(\s+)/).filter(Boolean).map((t) => {
        if (/^\s+$/.test(t)) return document.createTextNode(' ');
        const w = document.createElement('span'), inner = document.createElement('span');
        w.className = 'w'; inner.textContent = t; inner.style.setProperty('--i', String(i++));
        w.append(inner);
        return w;
      });
      child.replaceWith(...parts);
    }
  };
  walk(el);
  el.classList.add('split');
}

if (!still) {
  const rise = document.querySelectorAll<HTMLElement>('[data-rise]');
  rise.forEach(splitWords);
  onView([...rise, ...document.querySelectorAll('.open')], (el) => el.classList.add('in'));
}

// A link that holds a picture hands that picture to the next page.
document.addEventListener('click', (e) => {
  if (still || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const pic = (e.target as Element).closest('a[data-grow]')?.querySelector<HTMLElement>('[data-pic]');
  if (!pic) return;
  root.classList.remove('pic-morph');
  pic.style.viewTransitionName = 'lead';
  try { sessionStorage.setItem('grow', '1'); } catch { /* private mode: the page still opens */ }
});
addEventListener('pageshow', (e) => {
  if (e.persisted) document.querySelectorAll<HTMLElement>('[data-pic]').forEach((p) => (p.style.viewTransitionName = ''));
});

// ---- The glass lens ---------------------------------------------------------------------------
// Draws how far each pixel near the edge should bend, then uses it as a displacement filter.
// Chromium only: other browsers keep the frosted glass from the stylesheet.
const chromium = !!(navigator as { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands.some((b) => b.brand === 'Chromium');
let count = 0;
function lens(el: HTMLElement) {
  const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
  if (w < 20 || h < 20 || w * h > 420_000) return;
  const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2), edge = Math.min(22, h / 2.4);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d')!, img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = x + .5 - w / 2, py = y + .5 - h / 2;
    const qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
    let nx = 0, ny = 0, inside: number;
    if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); inside = r - l; nx = qx / l; ny = qy / l; }
    else if (qx > qy) { inside = r - qx; nx = 1; } else { inside = r - qy; ny = 1; }
    const k = Math.max(0, 1 - Math.max(0, inside) / edge) ** 2, i = (y * w + x) * 4;
    img.data[i] = 128 - 127 * k * nx * Math.sign(px); img.data[i + 1] = 128 - 127 * k * ny * Math.sign(py);
    img.data[i + 2] = 128; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const id = el.dataset.lens ??= `lens${count++}`;
  let svg = document.getElementById('lenses');
  if (!svg) { document.body.insertAdjacentHTML('beforeend', '<svg id="lenses" width="0" height="0" style="position:absolute" aria-hidden="true"></svg>'); svg = document.getElementById('lenses')!; }
  document.getElementById(id)?.remove();
  svg.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="46" xChannelSelector="R" yChannelSelector="G"/></filter>`);
  el.style.setProperty('--lens', `url(#${id})`);
  el.style.setProperty('--frost', '5px');
}
if (chromium && mouse && !root.classList.contains('lite') && !matchMedia('(prefers-reduced-transparency: reduce)').matches) {
  const start = () => {
    const ro = new ResizeObserver((list) => list.forEach((e) => lens(e.target as HTMLElement)));
    document.querySelectorAll<HTMLElement>('.glass').forEach((g) => ro.observe(g));
  };
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
  // Bending the picture again on every frame is slow, so the lens rests while the page moves.
  let rest = 0;
  addEventListener('scroll', () => {
    if (!rest) root.classList.add('moving');
    clearTimeout(rest);
    rest = window.setTimeout(() => { rest = 0; root.classList.remove('moving'); }, 220);
  }, { passive: true });
}
