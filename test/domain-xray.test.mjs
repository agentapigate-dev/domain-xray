import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeDomain, parseArgs } from '../src/args.mjs';
import { runCli } from '../src/cli.mjs';

const SAMPLE_VERSUS_PAYLOAD = {
  ok: true,
  index_engine: 'AgentAPIGate Authority & Hiring Index',
  mode: 'versus',
  cached_ttl_sec: 86400,
  primary: {
    domain: 'cursor.com',
    authority: {
      authority_score: 97,
      global_rank: 760,
      referring_domains_total: 24341,
      backlinks_total_estimate: 511161,
      top_referring_domains: [
        { source_domain: 'google.com', authority_score: 100, is_dofollow: true, sample_anchor: null },
        { source_domain: 'huggingface.co', authority_score: 98, is_dofollow: true, sample_anchor: null },
      ],
    },
    hiring_radar: {
      active_openings_total: 93,
      ats_platforms_detected: ['Ashby'],
      department_breakdown: {
        engineering: 20,
        ai_ml: 8,
        product_design: 4,
        go_to_market: 60,
        operations: 1,
      },
      roadmap_signal_brief:
        '93 active openings tracked on Ashby. Commercial go-to-market scaling (65% Sales/Marketing/CS vs 30% Eng/AI).',
      top_openings: [
        {
          title: 'Regional Director, AI Deployment, Federal',
          department: 'Customer Success',
          location: 'Remote',
          remote: true,
          salary_range: null,
          ats_platform: 'Ashby',
          posted_at: '2026-11-18',
        },
      ],
    },
  },
  versus: {
    domain: 'windsurf.com',
    authority: {
      authority_score: 97,
      global_rank: 5919,
      referring_domains_total: 3886,
      backlinks_total_estimate: 73834,
      top_referring_domains: [
        { source_domain: 'google.com', authority_score: 100, is_dofollow: true, sample_anchor: null },
      ],
    },
    hiring_radar: {
      active_openings_total: 0,
      ats_platforms_detected: [],
      department_breakdown: {
        engineering: 0,
        ai_ml: 0,
        product_design: 0,
        go_to_market: 0,
        operations: 0,
      },
      roadmap_signal_brief:
        'No active public ATS openings currently indexed for windsurf.com; monitor via --deep or ATS alerts for upcoming hiring waves.',
      top_openings: [],
    },
  },
  comparison_highlights: [
    'Authority & LinkGraph: tied at Authority 97 (24,341 vs 3,886 referring domains, 6.3x lead for cursor.com).',
    'Global Web Rank: cursor.com ranks higher (#760 vs #5,919).',
  ],
  deep_unlock: {
    flag: '--deep',
    env_var: 'AGENTAPIGATE_API_KEY',
    signup_url: 'https://agentapigate.ai/signup?utm_source=oss_domain_xray',
  },
};

function makeBuffer() {
  let out = '';
  return {
    write(chunk) {
      out += String(chunk);
    },
    text() {
      return out;
    },
  };
}

function makeResponse(status, body, headers = {}) {
  const hdrs = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v)]));
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (k) => hdrs.get(String(k).toLowerCase()) ?? null,
    },
    json: async () => body,
  };
}

describe('domain-xray CLI', () => {
  it('1. normalizes domains and parses positional & flag syntax cleanly', () => {
    assert.equal(normalizeDomain('https://www.Cursor.com/pricing'), 'cursor.com');
    assert.equal(normalizeDomain('127.0.0.1'), null);

    const a = parseArgs(['cursor.com', '--vs', 'windsurf.com', '--markdown']);
    assert.equal(a.domain, 'cursor.com');
    assert.equal(a.vs, 'windsurf.com');
    assert.equal(a.markdown, true);
    assert.equal(a.error, null);

    const b = parseArgs(['stripe.com', 'adyen.com', '--json']);
    assert.equal(b.domain, 'stripe.com');
    assert.equal(b.vs, 'adyen.com');
    assert.equal(b.json, true);

    const bad = parseArgs(['cursor.com', '--vs', 'cursor.com']);
    assert.ok(bad.error && bad.error.includes('differ'));
  });

  it('2. renders crisp ANSI terminal, Markdown, and JSON reports with zero source leaks', async () => {
    const mockFetch = async () =>
      makeResponse(200, SAMPLE_VERSUS_PAYLOAD, {
        'x-ratelimit-limit': '5',
        'x-ratelimit-remaining': '4',
      });

    // Terminal ANSI mode
    const outTerm = makeBuffer();
    const errTerm = makeBuffer();
    const code1 = await runCli(['cursor.com', '--vs', 'windsurf.com', '--color'], {
      stdout: outTerm,
      stderr: errTerm,
      env: {},
      fetchImpl: mockFetch,
      isTTY: true,
    });
    assert.equal(code1, 0);
    assert.match(outTerm.text(), /DOMAIN X-RAY · cursor\.com vs windsurf\.com/);
    assert.match(outTerm.text(), /24,341/);
    assert.match(outTerm.text(), /93 active openings/);
    assert.match(outTerm.text(), /utm_source=oss_domain_xray/);

    // Markdown mode
    const outMd = makeBuffer();
    const code2 = await runCli(['cursor.com', '--vs', 'windsurf.com', '--md'], {
      stdout: outMd,
      stderr: makeBuffer(),
      env: {},
      fetchImpl: mockFetch,
      isTTY: false,
    });
    assert.equal(code2, 0);
    assert.match(outMd.text(), /# Domain X-Ray: `cursor\.com` vs `windsurf\.com`/);
    assert.match(outMd.text(), /\| \*\*Authority Score \(0–100\)\*\* \| \*\*97\*\* \| \*\*97\*\* \|/);

    // JSON mode
    const outJson = makeBuffer();
    const code3 = await runCli(['cursor.com', '--vs', 'windsurf.com', '--json'], {
      stdout: outJson,
      stderr: makeBuffer(),
      env: {},
      fetchImpl: mockFetch,
      isTTY: false,
    });
    assert.equal(code3, 0);
    const parsed = JSON.parse(outJson.text());
    assert.equal(parsed.primary.domain, 'cursor.com');
    assert.equal(parsed.versus.domain, 'windsurf.com');
  });

  it('3. handles 429 FREE_PREVIEW_HOURLY_CAP gracefully with signup CTA', async () => {
    const mockFetch = async () =>
      makeResponse(
        429,
        {
          ok: false,
          error: {
            code: 'FREE_PREVIEW_HOURLY_CAP',
            message: 'Free 0-key preview limit reached (5 runs/hour per IP).',
            retry_after_sec: 1800,
            signup_url: 'https://agentapigate.ai/signup?utm_source=oss_domain_xray',
          },
        },
        { 'retry-after': '1800' }
      );

    const out = makeBuffer();
    const err = makeBuffer();
    const code = await runCli(['cursor.com', '--no-color'], {
      stdout: out,
      stderr: err,
      env: {},
      fetchImpl: mockFetch,
      isTTY: false,
    });
    assert.equal(code, 3);
    assert.match(err.text(), /FREE_PREVIEW_HOURLY_CAP/);
    assert.match(err.text(), /AGENTAPIGATE_API_KEY/);
    assert.match(err.text(), /utm_source=oss_domain_xray/);
  });

  it('4. supports --deep with and without AGENTAPIGATE_API_KEY', async () => {
    const calledUrls = [];
    const mockFetch = async (url, init) => {
      calledUrls.push({ url, auth: init?.headers?.Authorization || null });
      if (url.includes('/v1/public/xray/preview')) {
        return makeResponse(200, SAMPLE_VERSUS_PAYLOAD);
      }
      if (url.includes('/v1/seo/backlinks/referring_domains')) {
        return makeResponse(200, {
          ok: true,
          data: { referring_domains: [{ source_domain: 'github.com', authority_score: 99 }] },
        });
      }
      if (url.includes('/v1/jobs/aggregated/search')) {
        return makeResponse(200, {
          ok: true,
          data: { jobs: [{ job_title: 'Staff Inference Engineer', location: 'SF', ats_platform: 'Ashby' }] },
        });
      }
      return makeResponse(200, {
        ok: true,
        data: { results: [{ title: 'Cursor Pricing', link: 'https://cursor.com/pricing', snippet: 'Pro plan' }] },
      });
    };

    // Without key -> shows preview + export instruction
    const outNoKey = makeBuffer();
    const cNoKey = await runCli(['cursor.com', '--deep', '--no-color'], {
      stdout: outNoKey,
      stderr: makeBuffer(),
      env: {},
      fetchImpl: mockFetch,
      isTTY: false,
    });
    assert.equal(cNoKey, 0);
    assert.match(outNoKey.text(), /export AGENTAPIGATE_API_KEY/);
    assert.equal(calledUrls.length, 1);

    // With key -> calls deep endpoints with Bearer token
    calledUrls.length = 0;
    const outWithKey = makeBuffer();
    const cWithKey = await runCli(['cursor.com', '--deep', '--no-color'], {
      stdout: outWithKey,
      stderr: makeBuffer(),
      env: { AGENTAPIGATE_API_KEY: 'aag_live_test_123' },
      fetchImpl: mockFetch,
      isTTY: false,
    });
    assert.equal(cWithKey, 0);
    assert.equal(calledUrls.length, 4);
    assert.equal(calledUrls[0].auth, 'Bearer aag_live_test_123');
    assert.match(outWithKey.text(), /DEEP INTELLIGENCE/);
    assert.match(outWithKey.text(), /Staff Inference Engineer/);
    assert.match(outWithKey.text(), /github\.com\(99\)/);
  });
});
