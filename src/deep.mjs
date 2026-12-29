import { DEFAULT_API_BASE, PKG_VERSION } from './args.mjs';

async function safeGetJson(url, apiKey, fetchImpl, timeoutMs = 15_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'X-Source': 'oss_domain_xray',
        'User-Agent': `domain-xray/${PKG_VERSION}`,
      },
      signal: controller.signal,
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      const msg =
        body?.error?.message ||
        (typeof body?.error === 'string' ? body.error : null) ||
        `HTTP ${res.status}`;
      return { ok: false, status: res.status, error: msg, data: null };
    }
    return {
      ok: true,
      status: res.status,
      costUsd: res.headers?.get?.('x-aag-cost-usd') || null,
      data: body?.data ?? body,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : String(err),
      data: null,
    };
  } finally {
    clearTimeout(timer);
  }
}

function extractSerpItems(data) {
  const list =
    data?.results ||
    data?.organic ||
    data?.organic_results ||
    data?.items ||
    (Array.isArray(data) ? data : []);
  if (!Array.isArray(list)) return [];
  return list.slice(0, 5).map((item) => ({
    title: String(item.title || '').trim(),
    url: String(item.link || item.url || '').trim(),
    snippet: String(item.snippet || item.description || '').trim().slice(0, 140),
  })).filter((x) => x.title && x.url);
}

function extractRefDomains(data) {
  const list =
    data?.referring_domains ||
    data?.items ||
    data?.domains ||
    (Array.isArray(data) ? data : []);
  if (!Array.isArray(list)) return [];
  return list.slice(0, 15).map((item) => ({
    source_domain: String(item.source_domain || item.domain || item.referring_domain || '').trim(),
    authority_score: Number(item.authority_score ?? item.domain_rating ?? item.dr ?? 0) || 0,
  })).filter((x) => x.source_domain);
}

function extractDeepJobs(data) {
  const list = data?.jobs || data?.items || data?.results || (Array.isArray(data) ? data : []);
  if (!Array.isArray(list)) return [];
  return list.slice(0, 15).map((item) => ({
    title: String(item.job_title || item.title || '').trim(),
    location: String(item.location || item.city || (item.remote ? 'Remote' : 'Global')).trim(),
    ats_platform: String(item.ats_platform || item.source_ats || 'ATS').trim(),
    url: String(item.url || item.final_url || '').trim(),
  })).filter((x) => x.title);
}

export async function fetchDeepEnrichment(
  { domains, apiKey, apiBase = DEFAULT_API_BASE },
  fetchImpl = globalThis.fetch
) {
  const base = (apiBase || DEFAULT_API_BASE).replace(/\/+$/, '');
  const results = {};

  for (const domain of domains) {
    const brand = domain.split('.')[0] || domain;
    const [backlinksRes, jobsRes, serpRes] = await Promise.all([
      safeGetJson(
        `${base}/v1/seo/backlinks/referring_domains?domain=${encodeURIComponent(domain)}&limit=15&format=compact`,
        apiKey,
        fetchImpl
      ),
      safeGetJson(
        `${base}/v1/jobs/aggregated/search?company=${encodeURIComponent(brand)}&limit=15&format=compact`,
        apiKey,
        fetchImpl
      ),
      safeGetJson(
        `${base}/v1/search/google/web?q=${encodeURIComponent(`"${domain}" OR "${brand}" pricing OR launch`)}&num=5&format=compact`,
        apiKey,
        fetchImpl
      ),
    ]);

    results[domain] = {
      referring_domains_extended: backlinksRes.ok ? extractRefDomains(backlinksRes.data) : [],
      openings_extended: jobsRes.ok ? extractDeepJobs(jobsRes.data) : [],
      live_web_mentions: serpRes.ok ? extractSerpItems(serpRes.data) : [],
      warnings: [
        !backlinksRes.ok ? `backlinks: ${backlinksRes.error}` : null,
        !jobsRes.ok ? `jobs: ${jobsRes.error}` : null,
        !serpRes.ok ? `search: ${serpRes.error}` : null,
      ].filter(Boolean),
    };
  }

  return results;
}
