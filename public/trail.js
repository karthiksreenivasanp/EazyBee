// Dirt trail behind the home path: one orthogonal route through the centre of every stepping stone,
// drawn under the stones and their name tags. Pure decoration: no input, no layout change.
const NS = 'http://www.w3.org/2000/svg';

// Disc centre measured from its node (nodes carry the --x offset; the disc itself may bob), relative to the path box.
function centres(pathEl) {
  const box = pathEl.getBoundingClientRect();
  return [...pathEl.querySelectorAll('.node')].map(node => {
    const d = node.querySelector('.disc'), r = node.getBoundingClientRect();
    return { x: r.left - box.left + r.width / 2, y: r.top - box.top + d.offsetTop + d.offsetHeight / 2, top: r.top - box.top, bottom: r.bottom - box.top, done: node.classList.contains('done') };
  });
}
// Down from a stone (behind its tag), across in the gap, down into the next stone.
function route(pts) {
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], mid = Math.round((a.bottom + b.top) / 2); d += ` V${mid} H${b.x} V${b.y}`; }
  return d;
}
const line = (d, stroke, width) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', stroke); p.setAttribute('stroke-width', width); p.setAttribute('stroke-linejoin', 'miter'); return p; };

export function drawTrail(pathEl) {
  pathEl.querySelectorAll(':scope > svg.trail').forEach(s => s.remove());
  const pts = centres(pathEl);
  if (pts.length < 2) return null;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'trail'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('width', pathEl.clientWidth); svg.setAttribute('height', pathEl.scrollHeight);
  const all = route(pts), lastDone = pts.map(p => p.done).lastIndexOf(true);
  svg.append(line(all, '#8A5A30', 36), line(all, '#E3C283', 24));
  if (lastDone > 0) svg.append(line(route(pts.slice(0, lastDone + 1)), '#F2C46B', 24));
  pathEl.prepend(svg);
  return svg;
}
export const drawTrails = root => root.querySelectorAll('.path').forEach(drawTrail);
