// Exports: UTF-8 CSV with spreadsheet formula-injection protection, JSON, SVG and PNG snapshots.
export function cell(v) {
  if (v === null || v === undefined) return '';
  let s = String(v);
  if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export const csv = (head, rows) => '\ufeff' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
export function save(name, data, type = 'application/octet-stream') { const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })); const a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
export function svgPng(svg, name) {
  const c = svg.cloneNode(true); const src = [svg, ...svg.querySelectorAll('*')]; const dst = [c, ...c.querySelectorAll('*')];
  src.forEach((e, i) => { const k = getComputedStyle(e); for (const p of ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'font-family', 'font-size', 'font-weight', 'opacity', 'text-anchor']) dst[i].style.setProperty(p, k.getPropertyValue(p)); });
  const b = svg.getBoundingClientRect(); const vb = svg.viewBox.baseVal; const w = vb?.width || b.width; const hh = vb?.height || b.height; c.setAttribute('width', w); c.setAttribute('height', hh); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const u = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)], { type: 'image/svg+xml' })); const im = new Image();
  im.onload = () => { const k = document.createElement('canvas'); k.width = w * 2; k.height = hh * 2; const x = k.getContext('2d'); x.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--panel'); x.fillRect(0, 0, k.width, k.height); x.drawImage(im, 0, 0, k.width, k.height); k.toBlob((o) => o && save(`${name}.png`, o)); URL.revokeObjectURL(u); };
  im.src = u;
}
