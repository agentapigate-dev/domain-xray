# domain-xray

**X-ray any company domain from your terminal or AI coding agent — zero API keys, zero dependencies, `<1.5s`.**

One command reveals **Domain Authority**, **Referring-Domain LinkGraph** (`1.66B+` domains), and **Live Corporate ATS Hiring Velocity** (`1.095M+` active job openings across Greenhouse, Lever, Ashby, Workday, SmartRecruiters, and more) — plus head-to-head competitor battlecards and strategic roadmap signals inferred straight from real hiring mixes.

```bash
npx domain-xray cursor.com --vs windsurf.com
```

<p align="center">
  <img src="./assets/demo-cursor-vs-windsurf.svg" alt="npx domain-xray cursor.com --vs windsurf.com terminal output" width="960" />
</p>

---

## Quick Start

Requires **Node.js >= 18** (`0` runtime dependencies, instant `npx` execution):

```bash
# Head-to-head competitor battlecard
npx domain-xray cursor.com --vs windsurf.com

# Single company X-ray
npx domain-xray stripe.com

# GitHub / Notion / Slack-ready Markdown report
npx domain-xray supabase.com --vs neon.tech --markdown

# Machine-readable JSON for scripts & agent pipelines
npx domain-xray vercel.com --vs cloudflare.com --json
```

---

## Install as an AI Coding Agent Skill (`Claude Code`, `Cursor`, `Codex`, `Windsurf`)

Install this repo's native `SKILL.md` in one command via [`skills.sh`](https://skills.sh):

```bash
npx skills add agentapigate/domain-xray
```

Once installed, ask your agent:
- *"X-ray `stripe.com` vs `adyen.com` and summarize where each company is investing in Q1."*
- *"Benchmark `supabase.com` against `neon.tech` by referring domains and active engineering roles."*
- *"Generate a Markdown competitive battlecard comparing `linear.app` and `atlassian.com`."*

### Attach Scoped Remote MCP (`<15 KB` Context Footprint)

For continuous autonomous research without bloating your agent's context window, drop `.mcp.json` into your workspace (each scoped slice exposes 15–16 focused tools under `15 KB`):

```json
{
  "mcpServers": {
    "agentapigate-b2b": {
      "type": "http",
      "url": "https://mcp.agentapigate.ai/mcp/b2b",
      "headers": { "Authorization": "Bearer ${AGENTAPIGATE_API_KEY}" }
    },
    "agentapigate-jobs": {
      "type": "http",
      "url": "https://mcp.agentapigate.ai/mcp/jobs",
      "headers": { "Authorization": "Bearer ${AGENTAPIGATE_API_KEY}" }
    },
    "agentapigate-search": {
      "type": "http",
      "url": "https://mcp.agentapigate.ai/mcp/search",
      "headers": { "Authorization": "Bearer ${AGENTAPIGATE_API_KEY}" }
    }
  }
}
```

---

## Live Sample Battlecards (`examples/`)

Every report below was generated directly from live `domain-xray --markdown` output (zero mocked numbers):

- [cursor.com vs windsurf.com](./examples/cursor-vs-windsurf.md) — AI Code Editors
- [supabase.com vs neon.tech](./examples/supabase-vs-neon.md) — Serverless Postgres
- [stripe.com vs adyen.com](./examples/stripe-vs-adyen.md) — Global Payments Infrastructure
- [vercel.com vs cloudflare.com](./examples/vercel-vs-cloudflare.md) — Frontend & Edge Cloud
- [linear.app vs atlassian.com](./examples/linear-vs-atlassian.md) — Issue Tracking & Engineering Ops

---

## Free Zero-Key Preview vs `--deep` Mode

| Capability | Zero-Key Preview (`npx domain-xray`) | Deep Mode (`--deep` + `AGENTAPIGATE_API_KEY`) |
| :--- | :--- | :--- |
| **Signup / API Key** | None required (`0` friction) | Free starter key in 10s ([Get Free Key](https://agentapigate.ai/signup?utm_source=oss_domain_xray)) |
| **Hourly Quota** | 5 runs/hour per IP (`A vs B` = 1 run) | 60 previews/hour (`$0`) + PAYG deep calls |
| **Authority & LinkGraph** | Authority Score, Global Rank, Total Ref Domains + Top-5 | Full referring-domain pagination & anchor text |
| **Corporate ATS Radar** | Active Openings, ATS Platforms, Dept Mix, Roadmap Brief + Top-5 | Full active role list, filters & multi-ATS search |
| **Live Web / Ads / Social** | — | Live Google SERP, Ads creatives & TikTok/YouTube transcripts |
| **Agent Protocols** | CLI (`--json` / `--markdown`) + `SKILL.md` | CLI + Scoped Remote MCP + x402 USDC pay-per-call |

```bash
export AGENTAPIGATE_API_KEY="aag_live_..."
npx domain-xray cursor.com --vs windsurf.com --deep --markdown
```

---

## How It Works (Architecture)

1. **`domain-xray` CLI** is a pure Node.js (`>=18`) zero-dependency ESM package calling the public `GET /v1/public/xray/preview` endpoint.
2. Snapshots are served from the **AgentAPIGate Authority & Hiring Index** (`1.66B+` LinkGraph domains + `1.095M+` corporate ATS job openings) with 24-hour edge caching so CLI runs complete in `<1.5s`.
3. Passing `--deep` with `AGENTAPIGATE_API_KEY` fans out to `/v1/seo/backlinks/referring_domains`, `/v1/jobs/aggregated/search`, and `/v1/search/google/web` over the same unified PAYG wallet.

---

## CLI Flags

```text
Usage:
  npx domain-xray <domain> [--vs <competitor>] [options]
  npx domain-xray <domainA> <domainB> [options]

Options:
  --vs <domain>    Compare a second domain head-to-head
  --markdown, --md Emit clean GitHub/Slack/PR-ready Markdown tables
  --json           Emit raw structured JSON output
  --deep           Append deeper backlinks, ATS roles & live SERP signals
  --color          Force ANSI color output even when piped
  --no-color       Disable ANSI color output
  -v, --version    Show version number
  -h, --help       Show help
```

---

## Maintainer & License

Maintained by **[AgentAPIGate](https://agentapigate.ai?utm_source=oss_domain_xray)** · Support: `dev@agentapigate.ai` · Licensed under [MIT](./LICENSE).
