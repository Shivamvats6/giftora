/** fetch with a timeout. Throws an Error with a readable message on network failure. */
export async function request(url, { method = 'GET', headers = {}, body, timeout = 15000 } = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const res = await fetch(url, { method, headers, body, signal: ctl.signal });
    const text = await res.text();
    let data; try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
    return { ok: res.ok, status: res.status, data };
  } catch (e) {
    throw new Error(e.name === 'AbortError' ? 'Provider request timed out' : `Could not reach provider (${e.cause?.code || e.message})`);
  } finally { clearTimeout(t); }
}
