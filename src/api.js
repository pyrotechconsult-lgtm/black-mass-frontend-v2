// API client: typed errors, timeouts, cancellation of superseded requests, polling for jobs.
/* global __API_BASE__ */
import { S } from './state.js';
export const BASE = typeof __API_BASE__ === 'string' ? __API_BASE__ : 'http://localhost:8000';
export class ApiError extends Error { constructor(m, status, kind) { super(m); this.status = status; this.kind = kind; } }
const live = new Map();
function detail(d) { if (Array.isArray(d)) return d.map((x) => `${(x.loc || []).slice(1).join('.') || 'input'}: ${x.msg}`).join('; '); return typeof d === 'string' ? d : 'request rejected'; }
export async function call(path, { method = 'GET', body, slot, timeout = 90000 } = {}) {
  if (slot && live.has(slot)) live.get(slot).abort('superseded');
  const c = new AbortController(); if (slot) live.set(slot, c); const t = setTimeout(() => c.abort('timeout'), timeout);
  try {
    const r = await fetch(BASE + path, { method, signal: c.signal, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(S.apiKey ? { 'X-API-Key': S.apiKey } : {}) }, body: body ? JSON.stringify(body) : undefined });
    let j = null; try { j = await r.json(); } catch { /* non-JSON error page */ }
    if (!r.ok) throw new ApiError(detail(j?.detail) + (r.status === 503 ? ' (service unavailable)' : ''), r.status, r.status === 422 ? 'invalid' : 'http');
    return j;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (c.signal.aborted) throw new ApiError(c.signal.reason === 'superseded' ? 'superseded' : 'The calculation service did not answer in time. A sleeping free-tier service can take a minute to wake: try again.', 0, c.signal.reason);
    throw new ApiError(`Cannot reach the calculation service at ${BASE}. Check that it is running and that this page's origin is in ALLOWED_ORIGINS.`, 0, 'offline');
  } finally { clearTimeout(t); if (slot && live.get(slot) === c) live.delete(slot); }
}
export async function job(kind, scenario, onProgress, extra = {}) {
  const { job_id: id } = await call('/api/v1/jobs', { method: 'POST', body: { kind, scenario, ...extra } });
  for (;;) {
    const j = await call(`/api/v1/jobs/${id}`); onProgress?.(j);
    if (j.status === 'done') return j.result;
    if (j.status === 'failed') throw new ApiError(j.error || 'job failed', 500, 'job');
    await new Promise((r) => setTimeout(r, 700));
  }
}
