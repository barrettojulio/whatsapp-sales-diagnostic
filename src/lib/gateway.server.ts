// Calls to Google services through the Lovable connector gateway.
const GATEWAY = 'https://connector-gateway.lovable.dev';

export class GatewayHttpError extends Error {
  code: number;
  response: { status: number };
  constructor(status: number, body: string) {
    super(`Provider request failed [${status}]: ${body.slice(0, 500)}`);
    this.code = status;
    this.response = { status };
  }
}

export async function gatewayFetch(connector: 'google_calendar' | 'google_mail', keyEnv: string, path: string, init: { method?: string; query?: Record<string, unknown>; body?: unknown } = {}) {
  const lovableKey = process.env['LOVABLE_API_KEY'];
  const connKey = process.env[keyEnv];
  if (!lovableKey || !connKey) throw new Error(`La conexión ${connector} no está configurada.`);
  const url = new URL(`${GATEWAY}/${connector}${path}`);
  for (const [k, v] of Object.entries(init.query ?? {})) {
    if (v === undefined || v === null) continue;
    if (Array.isArray(v)) v.forEach((item) => url.searchParams.append(k, String(item)));
    else url.searchParams.set(k, String(v));
  }
  const res = await fetch(url, {
    method: init.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      'X-Connection-Api-Key': connKey,
      ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
  });
  if (!res.ok) {
    const text = await res.text();
    console.error(`Gateway ${connector} ${path} [${res.status}]: ${text}`);
    throw new GatewayHttpError(res.status, text);
  }
  if (res.status === 204) return {};
  const text = await res.text();
  return text ? JSON.parse(text) : {};
}
