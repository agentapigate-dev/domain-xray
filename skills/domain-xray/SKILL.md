---
name: domain-xray
description: Run instant competitive intelligence X-rays on any company domain (Authority Score, Referring Domains, Global Web Rank, live corporate ATS hiring radar, department mix, and head-to-head competitor battlecards) with zero API keys via npx domain-xray, or unlock deep backlinks, live SERP, and ads intelligence via AgentAPIGate Scoped Remote MCP.
---

# Domain X-Ray — AI Agent Competitive Intelligence Skill

Use this skill whenever the user asks to research a company, benchmark a competitor, inspect a startup's hiring momentum, evaluate domain authority & backlink profiles, or generate a side-by-side competitive battlecard.

## 1. Zero-Key Instant X-Ray (CLI)

Run directly in any shell with Node.js >= 18 (zero dependencies, zero signup, `<1.5s`):

```bash
# Head-to-head competitor battlecard
npx --yes domain-xray cursor.com --vs windsurf.com

# Single company X-ray
npx --yes domain-xray stripe.com

# Clean Markdown tables ready for PRs, Notion, Slack, or executive briefs
npx --yes domain-xray supabase.com --vs neon.tech --markdown

# Machine-readable structured JSON for agent pipelines
npx --yes domain-xray vercel.com --vs cloudflare.com --json
```

### What the Zero-Key Preview Returns
- **Authority & Backlink Graph** (`AgentAPIGate Authority & Hiring Index`, 1.66B+ domains):
  - `authority_score` (0–100)
  - `global_rank`
  - `referring_domains_total` & `backlinks_total_estimate`
  - `top_referring_domains` (Top-5 high-authority domains)
- **Corporate ATS Hiring Radar** (1.095M+ active openings):
  - `active_openings_total` & detected ATS platforms (Greenhouse, Lever, Ashby, Workday, SmartRecruiters, etc.)
  - `department_breakdown` (`engineering`, `ai_ml`, `product_design`, `go_to_market`, `operations`)
  - `roadmap_signal_brief` (concise strategic inference from hiring mix)
  - `top_openings` (Top-5 live roles with department, location, remote status, and salary range when published)

> **Rate Limit**: Up to 5 unauthenticated previews/hour per IP (an `A --vs B` comparison counts as 1 run). Export `AGENTAPIGATE_API_KEY` for 60 previews/hour and `--deep` mode: https://agentapigate.ai/signup?utm_source=oss_domain_xray

## 2. Deep Research Mode (`--deep`)

When deeper referring-domain pagination, extended ATS role lists, and live web search signals are needed:

```bash
export AGENTAPIGATE_API_KEY="aag_live_..."
npx --yes domain-xray cursor.com --vs windsurf.com --deep --markdown
```

## 3. Native Scoped Remote MCP Servers (`<15 KB` Context Footprint)

For continuous autonomous research inside **Claude Code**, **Cursor**, **Windsurf**, or **OpenAI Codex**, attach only the scoped MCP slices you need (each exposes 15–16 focused tools under 15 KB so your agent context stays lean):

```json
{
  "mcpServers": {
    "agentapigate-b2b": {
      "type": "http",
      "url": "https://mcp.agentapigate.ai/mcp/b2b",
      "headers": {
        "Authorization": "Bearer ${AGENTAPIGATE_API_KEY}"
      }
    },
    "agentapigate-jobs": {
      "type": "http",
      "url": "https://mcp.agentapigate.ai/mcp/jobs",
      "headers": {
        "Authorization": "Bearer ${AGENTAPIGATE_API_KEY}"
      }
    },
    "agentapigate-search": {
      "type": "http",
      "url": "https://mcp.agentapigate.ai/mcp/search",
      "headers": {
        "Authorization": "Bearer ${AGENTAPIGATE_API_KEY}"
      }
    }
  }
}
```

## 4. Recommended Agent Workflow

1. Start with `npx --yes domain-xray <target> --vs <competitor> --json` to get deterministic authority, referring-domain ratio, and ATS hiring mix in `<1.5s`.
2. Inspect `hiring_radar.department_breakdown` and `hiring_radar.top_openings` to identify where the company is investing (e.g., AI/ML R&D vs enterprise GTM expansion).
3. If the user wants live SERP rankings, ad creatives, or full backlink exports, run with `--deep` or invoke tools from `agentapigate-b2b`, `agentapigate-jobs`, or `agentapigate-search` MCP servers.
4. Always cite exact numbers and timestamps returned by the tool; never fabricate metrics when a field is `0` or `null`.
