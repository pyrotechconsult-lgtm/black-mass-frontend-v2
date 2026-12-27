// SVG charts: linked time cursor, brush zoom, per-chart table, CSV and PNG.
import { S, on, emit, series as tseries } from './state.js';
import { css, esc, fmt, h, sig } from './util.js';
import { csv, save, svgPng } from './export.js';

export const PAL = ['--s1', '--s2', '--s3', '--s4', '--s5', '--s6', '--s7', '--s8'];
const DASH = { solid: '', dash: '7 4', dot: '2 3', long: '12 4' };
export function ticks(lo, hi, n = 5) {
  if (!(hi > lo)) { const p = Math.abs(lo) * 0.05 || 1; lo -= p; hi += p; }
  const raw = (hi - lo) / n; const m = 10 ** Math.floor(Math.log10(raw)); const s = [1, 2, 2.5, 5, 10].find((k) => k * m >= raw) * m; const out = [];
  for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + s * 1e-6; v += s) out.push(Math.abs(v) < s * 1e-9 ? 0 : v); return out;
}
const tf = (v, all) => { if (v !== 0 && Math.max(...all.map(Math.abs)) < 1e-3) return v.toExponential(1); const st = all.length > 1 ? Math.abs(all[1] - all[0]) : 1; const d = Math.max(0, Math.min(6, -Math.floor(Math.log10(st) + 1e-9) + (/[25]$/.test(String(st)) && st % 1 && String(st).endsWith('25') ? 1 : 0))); return v.toLocaleString('en-IN', { maximumFractionDigits: d }); };
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
let uid = 0;

function frame(title, unit, tools) {
  const el = h(`<div class="chart"><div class="ch"><h3>${title}${unit ? ` <small>${unit}</small>` : ''}</h3><div class="tools"><button data-a="table" aria-pressed="false">Table</button><button data-a="csv">CSV</button><button data-a="png">Image</button></div></div><div class="legend"></div><div class="plot"></div></div>`);
  el.querySelector('.tools').addEventListener('click', (e) => { const a = e.target.dataset.a; if (a) tools(a, e.target); }); return el;
}
function legendMark(s) { return `<svg viewBox="0 0 18 8" aria-hidden="true"><line x1="0" y1="4" x2="18" y2="4" style="stroke:var(${s.color})" stroke-width="3" stroke-dasharray="${s.dash ? DASH[s.dash] : ''}"/></svg>`; }

/** Time or x-y line chart.
 *  o: {title, unit, x:number[], xlabel, series:[{name,y,color,dash,step}], limits:[{v,name}], bands:[{lo,hi,color,name}], events:[{x,name}], height, time, log, ymin, ymax, points} */
export function line(o) {
  const id = `c${++uid}`; const off = new Set(); let el; let mode = 'plot'; const time = o.time !== false && !o.xy; const H = o.height || 210;
  const tools = (a, b) => {
    if (a === 'csv') save(`${slug(o.title)}.csv`, csv([o.xlabel || 'time_h', ...o.series.map((s) => `${s.name} [${o.unit || '-'}]`)], o.x.map((x, i) => [x, ...o.series.map((s) => s.y[i])])), 'text/csv;charset=utf-8');
    if (a === 'png') { const s = el.querySelector('.plot svg'); if (s) svgPng(s, slug(o.title)); }
    if (a === 'table') { mode = mode === 'plot' ? 'table' : 'plot'; b.setAttribute('aria-pressed', mode === 'table'); b.textContent = mode === 'table' ? 'Chart' : 'Table'; draw(); }
  };
  el = frame(o.title, o.unit, tools); const P = el.querySelector('.plot'); const L = el.querySelector('.legend');
  if (o.series.length > 1 || o.bands?.length) {
    L.innerHTML = o.series.map((s, i) => `<button data-i="${i}" aria-pressed="true">${legendMark(s)}${esc(s.name)}</button>`).join('') + (o.bands || []).filter((b) => b.name).map((b) => `<span class="row" style="gap:5px"><svg viewBox="0 0 18 8" width="18" height="8"><rect width="18" height="8" style="fill:var(${b.color})" opacity=".28"/></svg>${esc(b.name)}</span>`).join('');
    L.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; if (off.has(i)) off.delete(i); else if (off.size < o.series.length - 1) off.add(i); b.setAttribute('aria-pressed', !off.has(i)); draw(); });
  } else L.remove();
  let G = null; const tip = h('<div class="tip" hidden></div>');
  function draw() {
    if (mode === 'table') { const st = Math.max(1, Math.ceil(o.x.length / 60)); P.innerHTML = `<div class="scroll" style="max-height:${H + 30}px" tabindex="0"><table><thead><tr><th>${o.xlabel || 'Time, h'}</th>${o.series.map((s) => `<th>${esc(s.name)}</th>`).join('')}</tr></thead><tbody>${o.x.map((x, i) => (i % st ? '' : `<tr><td>${sig(x, 4)}</td>${o.series.map((s) => `<td>${sig(s.y[i], 4)}</td>`).join('')}</tr>`)).join('')}</tbody></table></div>`; return; }
    const W = Math.max(P.clientWidth || el.clientWidth || 420, 240); const m = { l: 52, r: 14, t: 8, b: 32 }; const z = time && S.zoom ? S.zoom : [Math.min(...o.x), Math.max(...o.x)];
    const idx = o.x.map((x, i) => i).filter((i) => o.x[i] >= z[0] - 1e-9 && o.x[i] <= z[1] + 1e-9); let lo = Infinity; let hi = -Infinity;
    const acc = (v) => { if (v === null || v === undefined || !Number.isFinite(v)) return; if (o.log && v <= 0) return; lo = Math.min(lo, v); hi = Math.max(hi, v); };
    o.series.forEach((s, k) => { if (!off.has(k)) idx.forEach((i) => acc(s.y[i])); }); (o.bands || []).forEach((b) => idx.forEach((i) => { acc(b.lo[i]); acc(b.hi[i]); })); (o.limits || []).forEach((q) => { if (q.fit !== false) acc(q.v); });
    if (lo === Infinity) { P.innerHTML = '<p class="muted small">No values in this range.</p>'; return; }
    if (o.ymin !== undefined) lo = Math.min(o.ymin, lo); if (o.ymax !== undefined) hi = Math.max(o.ymax, hi);
    const lg = o.log ? Math.log10 : (v) => v; let a = lg(lo); let b = lg(hi); if (b - a < 1e-9) { const p = Math.abs(a) * 0.04 || 1; a -= p; b += p; } const pad = (b - a) * 0.06; if (!(o.ymin !== undefined && lo === o.ymin)) a -= pad; b += pad;
    const X = (v) => m.l + (v - z[0]) / (z[1] - z[0] || 1) * (W - m.l - m.r); const Y = (v) => H - m.b - (lg(v) - a) / (b - a) * (H - m.t - m.b);
    const yt = o.log ? ticks(a, b, 5).filter((v) => Number.isInteger(+v.toFixed(6))).map((v) => 10 ** v) : ticks(a, b, 5); const xt = ticks(z[0], z[1], Math.max(3, Math.round(W / 90)));
    let g = yt.map((v) => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" style="stroke:var(--grid)"/><text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="12">${o.log ? v.toExponential(0).replace('e+', 'e') : tf(v, yt)}</text>`).join('') + xt.map((v) => `<text x="${X(v)}" y="${H - m.b + 16}" text-anchor="middle" font-size="12">${tf(v, xt)}</text>`).join('');
    g += `<line x1="${m.l}" x2="${W - m.r}" y1="${H - m.b}" y2="${H - m.b}" style="stroke:var(--line)"/><text x="${(m.l + W - m.r) / 2}" y="${H - 3}" text-anchor="middle" font-size="12">${esc(o.xlabel || 'Campaign time, h')}</text>`;
    for (const e of o.events || []) if (e.x >= z[0] && e.x <= z[1]) g += `<g><line x1="${X(e.x)}" x2="${X(e.x)}" y1="${m.t}" y2="${H - m.b}" style="stroke:var(--ink2)" stroke-dasharray="2 4" opacity=".55"/><title>${esc(e.name)}</title></g>`;
    for (const q of o.bands || []) { const u = idx.filter((i) => Number.isFinite(q.lo[i]) && Number.isFinite(q.hi[i])); if (u.length > 1) g += `<path d="M${u.map((i) => `${X(o.x[i])},${Y(q.hi[i])}`).join('L')}L${[...u].reverse().map((i) => `${X(o.x[i])},${Y(q.lo[i])}`).join('L')}Z" style="fill:var(${q.color})" opacity=".2"/>`; }
    for (const q of o.limits || []) if (lg(q.v) >= a && lg(q.v) <= b) g += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(q.v)}" y2="${Y(q.v)}" style="stroke:var(--bad)" stroke-dasharray="6 4"/><text x="${W - m.r - 3}" y="${Y(q.v) - 4}" text-anchor="end" font-size="12" style="fill:var(--bad)">${esc(q.name)}</text>`;
    o.series.forEach((s, k) => { if (off.has(k)) return; let d = ''; let pen = false; let py = 0; for (const i of idx) { const v = s.y[i]; if (v === null || v === undefined || !Number.isFinite(v) || (o.log && v <= 0)) { pen = false; continue; } const px = X(o.x[i]).toFixed(1); const yy = Y(v).toFixed(1); d += pen ? (s.step ? `H${px}V${yy}` : `L${px},${yy}`) : `M${px},${yy}`; pen = true; py = yy; }
      if (!s.points) g += `<path d="${d}" fill="none" style="stroke:var(${s.color})" stroke-width="2" stroke-linejoin="round" ${s.dash ? `stroke-dasharray="${DASH[s.dash]}"` : ''}/>`; if (s.points || o.points) g += idx.filter((i) => Number.isFinite(s.y[i]) && s.y[i] !== null).map((i) => `<circle cx="${X(o.x[i])}" cy="${Y(s.y[i])}" r="4" style="fill:var(${s.color});stroke:var(--panel)" stroke-width="1.5"/>`).join(''); });
    g += `<line class="cur" y1="${m.t}" y2="${H - m.b}" style="stroke:var(--ink)" stroke-width="1.2" hidden/><rect class="br" y="${m.t}" height="${H - m.t - m.b}" style="fill:var(--accent)" opacity=".18" hidden/>`;
    P.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(o.title)}${o.unit ? `, ${esc(o.unit)}` : ''}. ${o.series.map((s) => esc(s.name)).join(', ')}">${g}</svg>`; P.append(tip); G = { X, Y, W, m, z, idx }; cur();
  }
  function near(x) { let b = 0; let d = Infinity; for (const i of G.idx) { const e = Math.abs(o.x[i] - x); if (e < d) { d = e; b = i; } } return b; }
  function cur() {
    if (!G || mode !== 'plot') return; const c = P.querySelector('.cur'); if (!c) return; let x = null; if (time) { x = S.hover ?? tseries()[S.cursor]?.t_h ?? null; } else if (G.h !== undefined && G.h !== null) x = G.h;
    if (x === null || x < G.z[0] - 1e-9 || x > G.z[1] + 1e-9) { c.setAttribute('hidden', ''); return; } c.removeAttribute('hidden'); c.setAttribute('x1', G.X(x)); c.setAttribute('x2', G.X(x)); c.style.opacity = S.hover !== null || !time ? 1 : 0.45;
  }
  let drag = null;
  const px = (e) => { const r = P.getBoundingClientRect(); return (e.clientX - r.left) / r.width * G.W; }; const inv = (p) => G.z[0] + (p - G.m.l) / (G.W - G.m.l - G.m.r) * (G.z[1] - G.z[0]);
  P.addEventListener('pointermove', (e) => {
    if (!G || mode !== 'plot') return; const p = px(e); const i = near(inv(p)); const x = o.x[i];
    tip.innerHTML = `<b>${esc(o.xlabel || 'Time')} ${sig(x, 4)}${time ? ' h' : ''}</b><br>${o.series.map((s, k) => (off.has(k) ? '' : `<span style="color:var(${s.color})">■</span> ${esc(s.name)} ${sig(s.y[i], 4)}`)).filter(Boolean).join('<br>')}`; tip.hidden = false;
    const r = P.getBoundingClientRect(); const k = r.width / G.W; const left = G.X(x) * k; tip.style.left = `${left + (left > r.width * 0.6 ? -tip.offsetWidth - 12 : 12)}px`; tip.style.top = '6px';
    if (time) { S.hover = x; emit('hover'); } else { G.h = x; cur(); }
    if (drag !== null) { const b = P.querySelector('.br'); b.removeAttribute('hidden'); b.setAttribute('x', Math.min(drag, p)); b.setAttribute('width', Math.abs(p - drag)); }
  });
  P.addEventListener('pointerleave', () => { tip.hidden = true; drag = null; P.querySelector('.br')?.setAttribute('hidden', ''); if (time) { S.hover = null; emit('hover'); } else if (G) { G.h = null; cur(); } });
  P.addEventListener('pointerdown', (e) => { if (time && G && mode === 'plot' && e.pointerType === 'mouse') drag = px(e); });
  P.addEventListener('pointerup', (e) => { if (!time || !G || mode !== 'plot') return; const p = px(e); if (drag !== null && Math.abs(p - drag) > 12) { S.zoom = [inv(Math.min(p, drag)), inv(Math.max(p, drag))]; drag = null; emit('zoom'); } else { drag = null; const x = o.x[near(inv(p))]; const s = tseries(); if (s.length) { let b = 0; s.forEach((r, i) => { if (Math.abs(r.t_h - x) < Math.abs(s[b].t_h - x)) b = i; }); S.cursor = b; emit('cursor'); } } });
  P.addEventListener('dblclick', () => { if (time) { S.zoom = null; emit('zoom'); } });
  const un = on((w) => { if (!el.isConnected) { if (el._was) { un(); ro.disconnect(); } return; } if (w === 'cursor' || w === 'hover') cur(); if ((w === 'zoom' && time) || w === 'theme') draw(); });
  const ro = new ResizeObserver(() => { if (el.isConnected) { el._was = true; if (Math.abs((P.clientWidth || 0) - (G?.W || 0)) > 4) draw(); } }); ro.observe(P); el._draw = draw; el.id = id; return el;
}

/** Chart straight from the campaign time series. */
export function trend(title, unit, defs, opt = {}) {
  const s = opt.data || tseries(); const ev = (opt.taps || S.data?.summary?.taps || []).map((t) => ({ x: t.t_h, name: `${t.kind === 'slag' ? 'Slag' : 'Alloy'} tap ${fmt(t.kg, 0)} kg` }));
  return line({ title, unit, x: s.map((r) => r.t_h), series: defs.map(([k, name, color, dash], i) => ({ name, y: typeof k === 'function' ? s.map(k) : s.map((r) => r[k]), color: color || PAL[i], dash })), events: opt.events === false ? [] : ev, ...opt });
}

/** Horizontal bars, optionally signed. rows: [{name, v, color, note}] */
export function hbar(o) {
  const el = frame(o.title, o.unit, (a, b) => { if (a === 'csv') save(`${slug(o.title)}.csv`, csv(['item', o.unit || 'value'], o.rows.map((r) => [r.name, r.v])), 'text/csv;charset=utf-8'); if (a === 'png') svgPng(P.querySelector('svg'), slug(o.title)); if (a === 'table') { T = !T; b.textContent = T ? 'Chart' : 'Table'; draw(); } }); el.querySelector('.legend').remove(); const P = el.querySelector('.plot'); let T = false;
  function draw() {
    if (T) { P.innerHTML = `<table><tbody>${o.rows.map((r) => `<tr><td>${esc(r.name)}</td><td>${sig(r.v, 4)}</td></tr>`).join('')}</tbody></table>`; return; }
    const W = Math.max(P.clientWidth || 380, 260); const rh = o.rh || 24; const lw = Math.min(o.lw || 150, W * 0.42); const vw = 74; const H = o.rows.length * rh + 6; const mx = Math.max(...o.rows.map((r) => r.v || 0), 0); const mn = Math.min(...o.rows.map((r) => r.v || 0), 0); const K = (W - lw - vw * (mn < 0 ? 2 : 1) - 8) / ((mx - mn) || 1); const x0 = lw + 8 + (mn < 0 ? vw : 0) - mn * K;
    P.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(o.title)}">${o.rows.map((r, i) => { const v = r.v || 0; const w = Math.abs(v) * K; const x = v < 0 ? x0 - w : x0; const y = i * rh + 4; return `<g><title>${esc(r.name)}: ${sig(v, 4)} ${esc(o.unit || '')}${r.note ? `, ${esc(r.note)}` : ''}</title><rect x="0" y="${y - 3}" width="${W}" height="${rh - 1}" fill="transparent"/><text x="${lw}" y="${y + rh / 2 + 1}" text-anchor="end" font-size="13">${esc(r.name)}</text><rect x="${x}" y="${y}" width="${Math.max(w, 1)}" height="${rh - 9}" rx="2" style="fill:var(${r.color || '--s1'})"/><text class="t1" x="${v < 0 ? x - 4 : x + w + 5}" y="${y + rh / 2 + 1}" text-anchor="${v < 0 ? 'end' : 'start'}" font-size="13">${o.fmt ? o.fmt(v) : sig(v, 3)}</text></g>`; }).join('')}<line x1="${x0}" x2="${x0}" y1="0" y2="${H}" style="stroke:var(--line)"/></svg>`;
  }
  const ro = new ResizeObserver(() => draw()); ro.observe(P); return el;
}

/** 100% stacked bars. rows: [{name, parts:{k:v}}], keys:[[k,label,color]] */
export function stack(o) {
  const el = frame(o.title, o.unit, (a, b) => { if (a === 'csv') save(`${slug(o.title)}.csv`, csv(['item', ...o.keys.map((k) => k[1])], o.rows.map((r) => [r.name, ...o.keys.map((k) => r.parts[k[0]])])), 'text/csv;charset=utf-8'); if (a === 'png') svgPng(P.querySelector('svg'), slug(o.title)); if (a === 'table') { T = !T; b.textContent = T ? 'Chart' : 'Table'; draw(); } }); const P = el.querySelector('.plot'); let T = false;
  el.querySelector('.legend').innerHTML = o.keys.map((k) => `<span class="row" style="gap:5px"><svg viewBox="0 0 18 8" width="18" height="8"><rect width="18" height="8" rx="2" style="fill:var(${k[2]})"/></svg>${esc(k[1])}</span>`).join('');
  function draw() {
    if (T) { P.innerHTML = `<div class="scroll"><table><thead><tr><th></th>${o.keys.map((k) => `<th>${k[1]}</th>`).join('')}</tr></thead><tbody>${o.rows.map((r) => `<tr><td>${esc(r.name)}</td>${o.keys.map((k) => `<td>${sig(r.parts[k[0]], 3)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; return; }
    const W = Math.max(P.clientWidth || 380, 260); const rh = 28; const lw = o.lw || 60; const H = o.rows.length * rh + 4;
    P.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(o.title)}">${o.rows.map((r, i) => { const pos = o.keys.map((k) => Math.max(r.parts[k[0]] || 0, 0)); const t = pos.reduce((a, b) => a + b, 0) || 1; let x = lw + 8; const K = (W - lw - 12) / t; return `<text x="${lw}" y="${i * rh + 18}" text-anchor="end" font-size="13" class="t1">${esc(r.name)}</text>${o.keys.map((k, j) => { const w = pos[j] * K; const s = w > 0.4 ? `<g><title>${esc(r.name)}, ${esc(k[1])}: ${sig(r.parts[k[0]], 3)}${o.pct === false ? '' : ' %'}</title><rect x="${x}" y="${i * rh + 4}" width="${Math.max(w - 2, 0.6)}" height="19" rx="2" style="fill:var(${k[2]})"/>${w > 40 ? `<text x="${x + w / 2 - 1}" y="${i * rh + 18}" text-anchor="middle" font-size="12" style="fill:#fff;font-weight:600">${sig(r.parts[k[0]], 3)}</text>` : ''}</g>` : ''; x += w; return s; }).join('')}`; }).join('')}</svg>`;
  }
  const ro = new ResizeObserver(() => draw()); ro.observe(P); return el;
}

/** Waterfall of signed terms ending in a total. rows [{name,v,total}] */
export function waterfall(o) {
  const el = frame(o.title, o.unit, (a) => { if (a === 'csv') save(`${slug(o.title)}.csv`, csv(['item', o.unit], o.rows.map((r) => [r.name, r.v])), 'text/csv;charset=utf-8'); if (a === 'png') svgPng(P.querySelector('svg'), slug(o.title)); }); el.querySelector('.legend').remove(); el.querySelector('[data-a=table]').remove(); const P = el.querySelector('.plot');
  function draw() {
    const W = Math.max(P.clientWidth || 500, 300); const rh = 23; const lw = Math.min(190, W * 0.36); const H = o.rows.length * rh + 4; let c = 0; const pts = o.rows.map((r) => { const a = r.total ? 0 : c; const b = r.total ? r.v : c + r.v; c = b; return [a, b]; }); const mn = Math.min(0, ...pts.flat()); const mx = Math.max(...pts.flat()); const K = (W - lw - 92) / (mx - mn || 1); const X = (v) => lw + 8 + (v - mn) * K;
    P.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(o.title)}">${o.rows.map((r, i) => { const [a, b] = pts[i]; const x = X(Math.min(a, b)); const w = Math.abs(b - a) * K; const col = r.total ? '--ink2' : r.v >= 0 ? '--s3' : '--s2'; return `<g><title>${esc(r.name)}: ${o.fmt(r.v)}</title><text x="${lw}" y="${i * rh + 16}" text-anchor="end" font-size="13" ${r.total ? 'class="t1"' : ''}>${esc(r.name)}</text><rect x="${x}" y="${i * rh + 4}" width="${Math.max(w, 1)}" height="15" rx="2" style="fill:var(${col})"/><text class="t1" x="${X(Math.max(a, b)) + 5}" y="${i * rh + 16}" font-size="12.5">${o.fmt(r.v)}</text></g>`; }).join('')}</svg>`;
  }
  const ro = new ResizeObserver(() => draw()); ro.observe(P); return el;
}

/** Two-column mass- or energy-conserving Sankey. left/right: [{name,v,color}] */
export function sankey(o) {
  const el = frame(o.title, o.unit, (a) => { if (a === 'csv') save(`${slug(o.title)}.csv`, csv(['side', 'stream', o.unit], [...o.left.map((x) => ['in', x.name, x.v]), ...o.right.map((x) => ['out', x.name, x.v])]), 'text/csv;charset=utf-8'); if (a === 'png') svgPng(P.querySelector('svg'), slug(o.title)); }); el.querySelector('.legend').remove(); el.querySelector('[data-a=table]').remove(); const P = el.querySelector('.plot'); const H = o.height || 330;
  function draw() {
    const W = Math.max(P.clientWidth || 600, 320); const L = o.left.filter((x) => x.v > 0); const R = o.right.filter((x) => x.v > 0); const sl = L.reduce((a, b) => a + b.v, 0); const sr = R.reduce((a, b) => a + b.v, 0); const gap = P.clientWidth < 620 ? 24 : 14; const K = Math.min((H - gap * (L.length - 1) - 8) / sl, (H - gap * (R.length - 1) - 8) / sr); const cx = W / 2; const slim = W < 620; const lab = slim ? 112 : 190; let s = ''; const hub = Math.max(sl, sr) * K; const y0 = (H - hub) / 2; const side = (A, tot, left) => { let y = (H - tot * K - gap * (A.length - 1)) / 2; let yh = y0; for (const a of A) { const t = a.v * K; const xa = left ? lab : cx + 13; const xb = left ? cx - 13 : W - lab; const [ya, yb] = left ? [y, yh] : [yh, y]; const q = (xb - xa) / 2; s += `<path d="M${xa},${ya}C${xa + q},${ya} ${xb - q},${yb} ${xb},${yb}V${yb + t}C${xb - q},${yb + t} ${xa + q},${ya + t} ${xa},${ya + t}Z" style="fill:var(${a.color})" opacity=".5"><title>${esc(a.name)}: ${o.fmt(a.v)}</title></path><rect x="${left ? lab - 7 : W - lab}" y="${y}" width="7" height="${Math.max(t, 1)}" style="fill:var(${a.color})"/><text x="${left ? lab - 13 : W - lab + 13}" y="${y + t / 2 + 4}" text-anchor="${left ? 'end' : 'start'}" font-size="13"><tspan class="t1">${o.fmt(a.v)}</tspan>${slim ? `<tspan x="${left ? lab - 13 : W - lab + 13}" dy="13" font-size="11">${esc(a.name)}</tspan>` : ` ${esc(a.name)}`}</text>`; y += t + gap; yh += t; } };
    side(L, sl, true); side(R, sr, false); s += `<rect x="${cx - 13}" y="${y0}" width="26" height="${hub}" rx="2" style="fill:var(--ink2)"/>`; P.innerHTML = `<svg viewBox="0 0 ${W} ${H + 7}" height="${H + 7}" role="img" aria-label="${esc(o.title)}: inputs ${o.fmt(sl)}, outputs ${o.fmt(sr)}">${s}</svg>`;
  }
  const ro = new ResizeObserver(() => draw()); ro.observe(P); return el;
}

const heat = (t) => { const c = [[27, 40, 49], [74, 60, 92], [150, 58, 86], [214, 92, 52], [240, 152, 62], [252, 214, 122], [255, 246, 214]]; const x = Math.max(0, Math.min(1, t)) * (c.length - 1); const i = Math.min(Math.floor(x), c.length - 2); const f = x - i; return `rgb(${c[i].map((v, k) => Math.round(v + (c[i + 1][k] - v) * f)).join(',')})`; };
export const heatColor = (T) => heat((T - 25) / 1700);
/** Depth-time temperature map. z[row=time][col=node] */
export function heatmap(o) {
  const el = frame(o.title, o.unit, (a) => { if (a === 'csv') save(`${slug(o.title)}.csv`, csv(['time_h', ...o.nodes], o.x.map((x, i) => [x, ...o.z[i]])), 'text/csv;charset=utf-8'); if (a === 'png') svgPng(P.querySelector('svg'), slug(o.title)); }); el.querySelector('.legend').innerHTML = `<span>25 °C</span><svg style="width:160px;height:10px" viewBox="0 0 160 10">${Array.from({ length: 40 }, (_, i) => `<rect x="${i * 4}" width="4.300" height="10" fill="${heat(i / 39)}"/>`).join('')}</svg><span>1,725 °C</span>`; el.querySelector('[data-a=table]').remove(); const P = el.querySelector('.plot'); const tip = h('<div class="tip" hidden></div>');
  function draw() {
    const W = Math.max(P.clientWidth || 500, 280); const H = 230; const m = { l: 150, r: 8, t: 4, b: 30 }; const st = Math.max(1, Math.ceil(o.x.length / 120)); const ii = o.x.map((_, i) => i).filter((i) => i % st === 0); const cw = (W - m.l - m.r) / ii.length; const rh = (H - m.t - m.b) / o.nodes.length; const xt = ticks(o.x[0], o.x.at(-1), 6);
    P.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(o.title)}">${ii.map((i, k) => o.nodes.map((_, j) => `<rect x="${(m.l + k * cw).toFixed(1)}" y="${(m.t + j * rh).toFixed(1)}" width="${(cw + 0.6).toFixed(1)}" height="${(rh + 0.4).toFixed(1)}" fill="${heatColor(o.z[i][j])}"/>`).join('')).join('')}${o.nodes.map((n, j) => `<text x="${m.l - 6}" y="${m.t + (j + 0.5) * rh + 4}" text-anchor="end" font-size="12">${esc(n)}</text>`).join('')}${xt.map((v) => `<text x="${m.l + (v - o.x[0]) / (o.x.at(-1) - o.x[0]) * (W - m.l - m.r)}" y="${H - 14}" text-anchor="middle" font-size="12">${v}</text>`).join('')}<text x="${(W + m.l) / 2}" y="${H - 1}" text-anchor="middle" font-size="12">Campaign time, h</text></svg>`; P.append(tip);
    P.onpointermove = (e) => { const r = P.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width * W; const py = (e.clientY - r.top) / r.height * H; const i = ii[Math.floor((px - m.l) / cw)]; const j = Math.floor((py - m.t) / rh); if (i === undefined || j < 0 || j >= o.nodes.length) { tip.hidden = true; return; } tip.hidden = false; tip.innerHTML = `<b>${o.nodes[j]}</b><br>${fmt(o.x[i], 2)} h: ${fmt(o.z[i][j], 0)} °C`; tip.style.left = `${Math.min(px * r.width / W + 10, r.width - 150)}px`; tip.style.top = `${py}px`; }; P.onpointerleave = () => { tip.hidden = true; };
  }
  const ro = new ResizeObserver(() => draw()); ro.observe(P); return el;
}

/** Observed-against-predicted parity plot. groups:[{name,color,pts:[{x,y,t}]}] */
export function parity(o) {
  const el = frame(o.title, o.unit, (a) => { if (a === 'csv') save(`${slug(o.title)}.csv`, csv(['group', 'case', 'observed', 'predicted'], o.groups.flatMap((g) => g.pts.map((p) => [g.name, p.t, p.x, p.y]))), 'text/csv;charset=utf-8'); if (a === 'png') svgPng(P.querySelector('svg'), slug(o.title)); }); el.querySelector('[data-a=table]').remove(); el.querySelector('.legend').innerHTML = o.groups.map((g) => `<span class="row" style="gap:5px"><svg viewBox="0 0 12 12" width="12" height="12">${g.open ? `<circle cx="6" cy="6" r="4.500" fill="none" stroke-width="2.200" style="stroke:var(${g.color})"/>` : `<circle cx="6" cy="6" r="5" style="fill:var(${g.color})"/>`}</svg>${esc(g.name)}</span>`).join(''); const P = el.querySelector('.plot');
  function draw() {
    const W = Math.max(P.clientWidth || 360, 260); const H = o.height || 320; const m = { l: 52, r: 12, t: 8, b: 36 }; const all = o.groups.flatMap((g) => g.pts.flatMap((p) => [p.x, p.y])); const mx = Math.max(...all) * 1.06; const X = (v) => m.l + v / mx * (W - m.l - m.r); const Y = (v) => H - m.b - v / mx * (H - m.t - m.b); const t = ticks(0, mx, 5);
    P.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(o.title)}">${t.map((v) => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" style="stroke:var(--grid)"/><text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="12">${tf(v, t)}</text><text x="${X(v)}" y="${H - m.b + 16}" text-anchor="middle" font-size="12">${tf(v, t)}</text>`).join('')}<path d="M${X(0)},${Y(0)}L${X(mx)},${Y(mx)}" style="stroke:var(--ink2)" stroke-dasharray="5 4"/>${o.groups.map((g) => g.pts.map((p) => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="4.500" ${g.open ? `fill="none" stroke-width="2" style="stroke:var(${g.color})"` : `style="fill:var(${g.color});stroke:var(--panel)" stroke-width="1"`}><title>${esc(p.t)}: observed ${sig(p.x, 3)}, model ${sig(p.y, 3)}</title></circle>`).join('')).join('')}<text x="${(W + m.l) / 2}" y="${H - 4}" text-anchor="middle" font-size="12">Published value</text><text transform="translate(12 ${H / 2}) rotate(-90)" text-anchor="middle" font-size="12">Model value</text></svg>`;
  }
  const ro = new ResizeObserver(() => draw()); ro.observe(P); return el;
}
export { css };
