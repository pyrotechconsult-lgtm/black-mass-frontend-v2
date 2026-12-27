// Application state: draft inputs, last result, shared time cursor and zoom window.
const subs = new Set();
export const S = { draft: {}, caps: null, data: null, resultKey: null, busy: false, error: null, health: 'checking', cursor: 0, zoom: null, hover: null, playing: false, speed: 8, view: 'overview', apiKey: '', loop: null, loopKey: null, jobs: {}, cache: {}, lastUpdate: null };
export const on = (f) => { subs.add(f); return () => subs.delete(f); };
export function emit(what) { for (const f of [...subs]) f(what); }
export const FIXTURE = { profile: 'NMC', feed_kg_h: 1000, power_kw: 1250, target_c: 1500, tariff_inr_kwh: 8, flux_kg_h: 110, carbon_kg_h: 15, hybrid: true, route: 'slag', fault: 'none' };
export const key = (d) => JSON.stringify(Object.entries(d).filter(([, v]) => v !== null && v !== undefined && v !== '').sort());
export const stale = () => !!S.data && S.resultKey !== key(S.draft);
export const series = () => S.data?.series || [];
export const at = () => { const s = series(); return s[Math.min(S.cursor, s.length - 1)] || null; };
export function set(k, v) { S.draft = { ...S.draft, [k]: v }; try { sessionStorage.setItem('bms.draft', JSON.stringify(S.draft)); } catch { /* storage may be blocked */ } emit('draft'); }
export function reset(d = FIXTURE) { S.draft = { ...d }; try { sessionStorage.removeItem('bms.draft'); } catch { /* ignore */ } emit('draft'); }
export function restore() { try { const x = JSON.parse(sessionStorage.getItem('bms.draft') || 'null'); if (x && typeof x === 'object') return x; } catch { /* ignore */ } return { ...FIXTURE }; }
