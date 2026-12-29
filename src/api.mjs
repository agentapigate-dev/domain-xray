import { DEFAULT_API_BASE, PKG_VERSION, SIGNUP_URL } from './args.mjs';

export class DomainXrayApiError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR', retryAfterSec = null, signupUrl = SIGNUP_URL, payload = null } = {}) {
    super(message);
    this.name = 'DomainXrayApiError';
    this.status = status;
    this.code = code;
    this.retryAfterSec = retryAfterSec;
    this.signupUrl = signupUrl;
    this.payload = payload;
  }
}

export async function fetchXrayPreview(
  { domain, vs = null, apiBase = DEFAULT_API_BASE, apiKey = null, timeoutMs = 15_000 },
  fetchImpl = globalThis.fetch
) {
  const base = (apiBase || DEFAULT_API_BASE).replace(/\/+$/, '');
  const params = new URLSearchParams({ domain });
  if (vs) params.set('vs', vs);
  const url = `${base}/v1/public/xray/preview?${params.toString()}`;

  const headers = {
    Accept: 'application/json',
    'User-Agent': `domain-xray/${PKG_VERSION}`,
    'X-Source': 'oss_domain_xray',
  };
  if (apiKey && apiKey.trim()) {
    headers.Authorization = `Bearer ${apiKey.trim()}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetchImpl(url, { method: 'GET', headers, signal: controller.signal });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      throw new DomainXrayApiError(
        `Request timed out after ${Math.round(timeoutMs / 1000)}s while contacting ${base}.`,
        { status: 504, code: 'TIMEOUT' }
      );
    }
    throw new DomainXrayApiError(
      `Network error contacting ${base}: ${err instanceof Error ? err.message : String(err)}`,
      { status: 0, code: 'NETWORK_ERROR' }
    );
  } finally {
    clearTimeout(timer);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  const rateLimit = {
    limit: res.headers?.get?.('x-ratelimit-limit') ? Number(res.headers.get('x-ratelimit-limit')) : null,
    remaining: res.headers?.get?.('x-ratelimit-remaining') ? Number(res.headers.get('x-ratelimit-remaining')) : null,
    reset: res.headers?.get?.('x-ratelimit-reset') ? Number(res.headers.get('x-ratelimit-reset')) : null,
  };

  if (res.status === 429) {
    const errObj = data && typeof data === 'object' ? data.error || {} : {};
    const retryAfterSec =
      Number(errObj.retry_after_sec || res.headers?.get?.('retry-after') || 3600) || 3600;
    const signupUrl = errObj.signup_url || SIGNUP_URL;
    throw new DomainXrayApiError(
      errObj.message ||
        'Free 0-key hourly preview limit reached (5 runs/hour per IP). Export AGENTAPIGATE_API_KEY to continue.',
      {
        status: 429,
        code: errObj.code || 'FREE_PREVIEW_HOURLY_CAP',
        retryAfterSec,
        signupUrl,
        payload: data,
      }
    );
  }

  if (!res.ok || !data || data.ok !== true) {
    const errObj = data && typeof data === 'object' ? data.error || {} : {};
    throw new DomainXrayApiError(
      errObj.message || `Unexpected API status HTTP ${res.status}`,
      {
        status: res.status,
        code: errObj.code || `HTTP_${res.status}`,
        payload: data,
      }
    );
  }

  return { data, rateLimit };
}
