export const PKG_VERSION = '1.0.0';
export const DEFAULT_API_BASE = 'https://api.agentapigate.ai';
export const SIGNUP_URL = 'https://agentapigate.ai/signup?utm_source=oss_domain_xray';

const VALID_DOMAIN_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;
const IPV4_RE = /^\d{1,3}(?:\.\d{1,3}){3}$/;

export function normalizeDomain(raw) {
  if (typeof raw !== 'string') return null;
  let value = raw.trim().toLowerCase();
  if (!value) return null;
  value = value.replace(/^https?:\/\//i, '');
  value = value.split('/')[0] || '';
  value = value.split('?')[0] || '';
  value = value.split('#')[0] || '';
  value = value.split(':')[0] || '';
  value = value.replace(/^www\./i, '').replace(/\.+$/, '');
  if (!value || value.length > 253) return null;
  if (IPV4_RE.test(value)) return null;
  if (!VALID_DOMAIN_RE.test(value)) return null;
  return value;
}

export function parseArgs(argv) {
  const opts = {
    domain: null,
    vs: null,
    markdown: false,
    json: false,
    deep: false,
    color: null, // true | false | null (auto)
    help: false,
    version: false,
    apiBase: process.env.DOMAIN_XRAY_API_BASE || DEFAULT_API_BASE,
    error: null,
  };

  const positional = [];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '-v' || arg === '--version') {
      opts.version = true;
    } else if (arg === '--markdown' || arg === '--md') {
      opts.markdown = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--deep') {
      opts.deep = true;
    } else if (arg === '--color') {
      opts.color = true;
    } else if (arg === '--no-color') {
      opts.color = false;
    } else if (arg === '--vs') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) {
        opts.error = 'Missing domain after --vs flag (example: --vs windsurf.com).';
        return opts;
      }
      opts.vs = next;
      i += 1;
    } else if (arg.startsWith('--vs=')) {
      opts.vs = arg.slice(5);
    } else if (arg === '--api-base') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) {
        opts.error = 'Missing URL after --api-base.';
        return opts;
      }
      opts.apiBase = next.replace(/\/+$/, '');
      i += 1;
    } else if (arg.startsWith('--api-base=')) {
      opts.apiBase = arg.slice(11).replace(/\/+$/, '');
    } else if (arg.startsWith('-')) {
      opts.error = `Unknown flag: ${arg}. Run "domain-xray --help" for usage.`;
      return opts;
    } else {
      positional.push(arg);
    }
  }

  if (opts.help || opts.version) {
    return opts;
  }

  if (positional.length === 0) {
    opts.help = true;
    return opts;
  }

  const primary = normalizeDomain(positional[0]);
  if (!primary) {
    opts.error = `Invalid domain "${positional[0]}". Example: npx domain-xray cursor.com --vs windsurf.com`;
    return opts;
  }
  opts.domain = primary;

  const rawSecond = opts.vs || (positional.length >= 2 ? positional[1] : null);
  if (rawSecond) {
    const normalizedVs = normalizeDomain(rawSecond);
    if (!normalizedVs) {
      opts.error = `Invalid comparison domain "${rawSecond}". Example: --vs windsurf.com`;
      return opts;
    }
    if (normalizedVs === primary) {
      opts.error = `Comparison domain must differ from "${primary}".`;
      return opts;
    }
    opts.vs = normalizedVs;
  }

  return opts;
}

export function getHelpText() {
  return [
    `domain-xray v${PKG_VERSION} — Instant domain authority, backlink graph & ATS hiring X-ray`,
    '',
    'USAGE',
    '  npx domain-xray <domain> [--vs <competitor>] [options]',
    '  npx domain-xray <domainA> <domainB> [options]',
    '',
    'EXAMPLES',
    '  npx domain-xray cursor.com --vs windsurf.com',
    '  npx domain-xray stripe.com --vs adyen.com --markdown',
    '  npx domain-xray supabase.com --json',
    '  AGENTAPIGATE_API_KEY=aag_live_... npx domain-xray vercel.com --vs cloudflare.com --deep',
    '',
    'OPTIONS',
    '  --vs <domain>    Compare a second domain head-to-head',
    '  --markdown, --md Emit clean GitHub/Slack/PR-ready Markdown tables',
    '  --json           Emit raw structured JSON output',
    '  --deep           Append deeper backlinks, ATS roles & live SERP signals (requires AGENTAPIGATE_API_KEY)',
    '  --color          Force ANSI color output even when piped',
    '  --no-color       Disable ANSI color output',
    '  -v, --version    Show version number',
    '  -h, --help       Show this help message',
    '',
    'RATE LIMITS & DEEP MODE',
    '  • Zero-key preview: up to 5 X-rays/hour per IP (A vs B counts as 1 run).',
    `  • Free API key (60 previews/hr + --deep mode): ${SIGNUP_URL}`,
    '',
  ].join('\n');
}
