// Small DOM and formatting helpers.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function fmt(v, d = 1) { if (v === null || v === undefined || !Number.isFinite(Number(v))) return 'n/a'; const q = Math.abs(v) < 0.5 * 10 ** -d ? 0 : Number(v); return q.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−'); }
export function sig(v, n = 3) { if (v === null || v === undefined || !Number.isFinite(+v)) return 'n/a'; if (+v === 0) return '0'; const a = Math.abs(v); if (a >= 1e6 || a < 1e-3) return (+v).toExponential(n - 1); return (+v).toLocaleString('en-IN', { maximumSignificantDigits: Math.max(n, Math.ceil(Math.log10(a + 1))) }); }
export const inr = (v, d = 0) => (v === null || v === undefined ? 'n/a' : (v < 0 ? '−₹' : '₹') + Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }));
export const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
export const EL = { Co: '--s1', Cu: '--s2', Ni: '--s3', Fe: '--s4', Li: '--s5', Si: '--s6', Mn: '--s7', P: '--s8' };
export const OX = { CoO: '--s1', Cu2O: '--s2', NiO: '--s3', FeO: '--s4', Li2O: '--s5', SiO2: '--s6', MnO: '--s7', CaO: '--s2', Al2O3: '--s1', MgO: '--s4', P2O5: '--s8', LiF: '--s8' };
const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅' };
export const chem = (s) => String(s).replace(/([A-Z][a-z]?|\))([0-9])/g, (_, a, b) => a + (SUB[b] ?? b));
export const panel = (cls, title, body, note = '') => `<section class="panel ${cls}">${title ? `<header><h2>${title}</h2>${note ? `<small>${note}</small>` : ''}</header>` : ''}${body}</section>`;
export function table(head, rows, opt = {}) { return `<div class="scroll" tabindex="0" role="region" aria-label="${esc(opt.label || 'Data table')}"><table><thead><tr>${head.map((x, i) => `<th scope="col"${opt.left?.includes(i) ? ' class="l"' : ''}>${x}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr${r.hl ? ' class="hl"' : ''}>${(r.cells || r).map((c, i) => `<td${opt.left?.includes(i) ? ' class="l"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
export const kpi = (label, val, unit = '', note = '') => `<div class="kpi"><small>${label}</small><b>${val}</b><i>${unit}</i>${note ? `<em>${note}</em>` : ''}</div>`;
export const head = (t, p, right = '') => `<div class="vh"><h1>${t}</h1><p>${p}</p>${right}</div>`;
