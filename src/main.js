// Shell, routing, time player and run handling.
import { S, on, emit, FIXTURE, at, key, reset, restore, series, stale } from './state.js';
import { $, $$, esc, fmt, h } from './util.js';
import { BASE, call } from './api.js';
import * as ops from './views/ops.js';
import * as sci from './views/science.js';
import * as biz from './views/business.js';

const V = { overview: ops.overview, flow: ops.flow, furnace: ops.furnace, design: ops.design, charge: ops.charge, trends: ops.trends, chemistry: sci.chemistry, reactions: sci.reactions, heat: sci.heat, gas: sci.gas, balance: sci.balance, economics: biz.economics, control: biz.control, model: biz.model, validation: biz.validation, literature: sci.literature, report: biz.report };
const NAV = [['Operate', ['overview', 'flow', 'furnace', 'control']], ['Set up', ['design', 'charge']], ['Results', ['trends', 'balance', 'heat', 'gas', 'economics', 'report']], ['Science', ['chemistry', 'reactions', 'model', 'validation', 'literature']]];
const app = $('#app'); let cur = null; let host = null; let timer = 0;

function shell() {
  app.innerHTML = `<div class="shell"><aside class="rail" id="rail"><div class="brand"><b>BlackMass-SMELT AI</b><span>Industry-X demonstration line</span></div><nav aria-label="Views">${NAV.map(([g, k]) => `<h2>${g}</h2>${k.map((v) => `<button data-v="${v}">${V[v].title}</button>`).join('')}`).join('')}</nav><div class="foot">Extractmet Private Limited<br>incubated at IIT Madras Research Park</div></aside><div class="strip" role="banner"></div><main id="view" tabindex="-1"></main><div class="player" role="group" aria-label="Campaign replay"></div></div>`;
  $('#rail').addEventListener('click', (e) => { const v = e.target.closest('[data-v]')?.dataset.v; if (v) go(v); }); strip(); player();
}
function strip() {
  const d = S.data; const st = stale(); const hl = { ok: ['good', '✓ Service ready'], checking: ['info', '… Contacting service'], down: ['bad', '✕ Service unreachable'] }[S.health]; const act = d?.alarms.filter((a) => a.off_h === null).length || 0;
  $('.strip').innerHTML = `<button class="btn menu" data-a="menu" aria-expanded="false" aria-controls="rail">Menu</button><span class="tag syn">! ${esc(d?.meta.status || 'SYNTHETIC / UNCALIBRATED')}</span><div class="grp"><small>Mode</small><b>Simulation</b></div><div class="grp"><small>Feed</small><b>${esc(S.caps?.profiles[d?.resolved.profile || S.draft.profile]?.label || 'n/a')}</b></div><div class="grp"><small>Case</small><b>${d ? (st ? 'inputs changed' : 'up to date') : 'not run'}</b></div><div class="grp"><small>Alarms standing</small><b>${act ? `▲ ${act}` : 'none'}</b></div><span class="tag ${hl[0]}">${hl[1]}</span><div class="grp"><small>Last good run</small><b class="num">${S.lastUpdate ? S.lastUpdate.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST' : 'n/a'}</b></div><span class="sp"></span><button class="btn" data-a="theme">${document.documentElement.dataset.theme === 'dark' ? 'Day screen' : 'Night screen'}</button><button class="btn pri" data-a="run" ${S.busy ? 'disabled' : ''}>${S.busy ? 'Running…' : st || !d ? 'Run campaign' : 'Run again'}</button>`;
}
function player() {
  const n = series().length; const r = at(); const P = $('.player'); if (!n) { P.hidden = true; return; } P.hidden = false;
  if (!P.dataset.ok) { P.dataset.ok = 1; P.innerHTML = '<button class="btn sm" data-p="play"></button><button class="btn sm hide" data-p="back" aria-label="One step back">−1</button><button class="btn sm hide" data-p="fwd" aria-label="One step forward">+1</button><button class="btn sm" data-p="reset">Start</button><input type="range" min="0" aria-label="Campaign time"><output class="num"></output><label class="small hide">Speed <select data-p="speed"><option>2</option><option>4</option><option selected>8</option><option>16</option><option>32</option></select></label>'; P.addEventListener('click', (e) => { const p = e.target.dataset.p; if (p === 'play') play(!S.playing); if (p === 'back') move(S.cursor - 1); if (p === 'fwd') move(S.cursor + 1); if (p === 'reset') { play(false); move(0); } }); $('input', P).addEventListener('input', (e) => { play(false); move(+e.target.value); }); $('select', P).addEventListener('change', (e) => { S.speed = +e.target.value; if (S.playing) { play(false); play(true); } }); }
  $('[data-p=play]', P).textContent = S.playing ? 'Pause' : 'Play'; const i = $('input', P); i.max = n - 1; i.value = S.cursor; i.setAttribute('aria-valuetext', `${fmt(r.t_h, 2)} hours`); $('output', P).textContent = `${fmt(r.t_h, 2)} of ${fmt(series().at(-1).t_h, 1)} h`;
}
const move = (i) => { S.cursor = Math.max(0, Math.min(series().length - 1, i)); emit('cursor'); };
function play(b) { clearInterval(timer); if (b && S.cursor >= series().length - 1) move(0); S.playing = b; if (b) timer = setInterval(() => { if (document.hidden) return; if (S.cursor >= series().length - 1) { play(false); return; } move(S.cursor + 1); }, 1000 / S.speed); player(); }

function render(keep = false) {
  cur?.unmount?.(); const m = $('#view'); const y = scrollY; cur = V[S.view]; $$('#rail [data-v]').forEach((b) => (b.dataset.v === S.view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'))); document.title = `${cur.title}, BlackMass-SMELT AI`; m.innerHTML = '';
  if (S.error) m.append(h(`<div class="banner bad" role="alert"><span>✕ ${esc(S.error)}</span>${S.needKey ? '<label for="akey" class="sr">API key</label><input id="akey" type="password" autocomplete="off" placeholder="API key">' : ''}<button class="btn sm" data-a="retry">Try again</button></div>`));
  if (!S.data || !S.caps) { cur = null; m.append(h(S.busy || S.health === 'checking' ? '<div class="panel"><h2>Calculating the first campaign</h2><p class="muted" style="margin-top:6px">Eight hours of furnace time are being simulated. The first request to a sleeping server can take about a minute.</p></div>' : `<div class="panel"><h2>No campaign loaded</h2><p style="margin:6px 0 10px">The calculation service at ${esc(BASE)} has not returned a result. Check that it is running, then try again.</p><button class="btn pri" data-a="retry">Try again</button></div>`)); return; }
  if (stale()) m.append(h('<div class="banner warn" role="status"><span>! Inputs have changed. Results below belong to the previous run.</span><button class="btn sm" data-a="run">Run campaign</button><button class="btn sm" data-a="revert">Undo changes</button></div>'));
  host = document.createElement('div'); host.innerHTML = cur.html(); m.append(host); cur.mount?.(host); if (keep) scrollTo(0, y);
}
export function go(v) { S.view = V[v] ? v : 'overview'; if (location.hash.slice(1) !== S.view) history.replaceState(null, '', `#${S.view}`); $('#rail').classList.remove('open'); render(); scrollTo(0, 0); $('#view').focus({ preventScroll: true }); }

async function run() {
  if (S.busy) return; S.busy = true; S.error = null; strip(); const body = Object.fromEntries(Object.entries(S.draft).filter(([, v]) => v !== null && v !== undefined && v !== '')); const k = key(S.draft);
  try { const d = await call('/api/v1/simulate', { method: 'POST', body, slot: 'sim' }); S.data = d; S.resultKey = k; S.cursor = d.series.length - 1; S.zoom = null; S.health = 'ok'; S.lastUpdate = new Date(); }
  catch (e) { if (e.message !== 'superseded') { S.error = e.message; S.needKey = e.status === 401 || e.status === 403; if (e.kind === 'offline' || e.kind === 'timeout') S.health = 'down'; } }
  S.busy = false; play(false); strip(); render(true); player();
}
async function boot() {
  S.draft = restore(); let th = null; try { th = localStorage.getItem('bms.theme'); } catch { /* ignore */ } if (th) document.documentElement.dataset.theme = th; S.view = V[location.hash.slice(1)] ? location.hash.slice(1) : 'overview'; shell(); render();
  try { S.caps = await call('/api/v1/capabilities'); S.health = 'ok'; strip(); await run(); } catch (e) { S.health = 'down'; S.error = e.message; strip(); render(); }
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-a]')?.dataset.a; const g = e.target.closest('[data-go]')?.dataset.go; if (g) go(g); if (a === 'run') run(); if (a === 'retry') { const kf = $('#akey'); if (kf?.value) S.apiKey = kf.value.trim(); S.needKey = false; S.error = null; S.health = 'checking'; render(); boot(); } if (a === 'menu') { const o = $('#rail').classList.toggle('open'); e.target.setAttribute('aria-expanded', o); if (o) $('#rail nav button').focus(); } else if (!e.target.closest('#rail')) $('#rail')?.classList.remove('open');
  if (a === 'theme') { const n = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = n; try { localStorage.setItem('bms.theme', n); } catch { /* ignore */ } strip(); emit('theme'); } if (a === 'reset') { reset(FIXTURE); render(true); strip(); } if (a === 'revert') { S.draft = { ...S.data.request }; for (const x of Object.keys(S.draft)) if (S.draft[x] === null || S.draft[x] === undefined) delete S.draft[x]; S.draft = JSON.parse(S.resultKey).reduce((o, [p, q]) => ({ ...o, [p]: q }), {}); render(true); strip(); } if (a === 'unzoom') { S.zoom = null; emit('zoom'); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#rail')?.classList.remove('open'); if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === ' ' && e.target === document.body) { e.preventDefault(); play(!S.playing); } });
on((w) => { if (w === 'cursor') { player(); if (cur?.tick && host?.isConnected) cur.tick(host); } if (w === 'draft') { strip(); const b = $('#view > .banner.warn'); if (stale() && !b && S.data) { const n = h('<div class="banner warn" role="status"><span>! Inputs have changed. Results below belong to the previous run.</span><button class="btn sm" data-a="run">Run campaign</button><button class="btn sm" data-a="revert">Undo changes</button></div>'); $('#view').prepend(n); } else if (!stale() && b) b.remove(); } if (w === 'view') render(true); });
addEventListener('hashchange', () => go(location.hash.slice(1)));
boot();
