import { SIGNUP_URL } from './args.mjs';

function makePalette(useColor) {
  const wrap = (open, close) => (s) => (useColor ? `\x1b[${open}m${s}\x1b[${close}m` : String(s));
  return {
    bold: wrap('1', '22'),
    dim: wrap('2', '22'),
    cyan: wrap('36', '39'),
    green: wrap('32', '39'),
    yellow: wrap('33', '39'),
    red: wrap('31', '39'),
    orange: wrap('38;5;208', '39'),
    white: wrap('97', '39'),
    gray: wrap('90', '39'),
  };
}

export function fmtNum(n) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  return Number(n).toLocaleString('en-US');
}

export function fmtRank(rank) {
  if (!rank || Number(rank) <= 0) return 'Unranked';
  return `#${Number(rank).toLocaleString('en-US')}`;
}

function progressBar(value, max = 100, width = 18) {
  const clamped = Math.max(0, Math.min(max, Number(value) || 0));
  const filled = Math.round((clamped / (max || 1)) * width);
  return `${'█'.repeat(filled)}${'░'.repeat(Math.max(0, width - filled))}`;
}

function padRight(str, len) {
  const s = String(str);
  return s.length >= len ? s : s + ' '.repeat(len - s.length);
}

function truncate(str, max) {
  const s = String(str || '');
  if (s.length <= max) return s;
  return `${s.slice(0, Math.max(1, max - 1))}…`;
}

function formatDeptSummary(dept) {
  if (!dept) return '—';
  const total =
    (dept.engineering || 0) +
    (dept.ai_ml || 0) +
    (dept.product_design || 0) +
    (dept.go_to_market || 0) +
    (dept.operations || 0);
  if (total <= 0) return 'No active ATS roles indexed';
  const parts = [];
  const pct = (v) => `${Math.round((v / total) * 100)}%`;
  if (dept.engineering) parts.push(`Eng ${dept.engineering} (${pct(dept.engineering)})`);
  if (dept.ai_ml) parts.push(`AI/ML ${dept.ai_ml} (${pct(dept.ai_ml)})`);
  if (dept.product_design) parts.push(`Prod ${dept.product_design} (${pct(dept.product_design)})`);
  if (dept.go_to_market) parts.push(`GTM ${dept.go_to_market} (${pct(dept.go_to_market)})`);
  if (dept.operations) parts.push(`Ops ${dept.operations} (${pct(dept.operations)})`);
  return parts.join(' · ');
}

export function renderTerminalReport(payload, { useColor = true, rateLimit = null, deep = null, deepRequestedWithoutKey = false } = {}) {
  const c = makePalette(useColor);
  const p = payload.primary;
  const v = payload.versus || null;
  const lines = [];
  const rule = c.gray('─'.repeat(76));

  const title = v
    ? `DOMAIN X-RAY · ${p.domain} vs ${v.domain}`
    : `DOMAIN X-RAY · ${p.domain}`;

  lines.push('');
  lines.push(`${c.orange('◆')} ${c.bold(c.white(title))}`);
  lines.push(
    c.dim(
      `  Source: ${payload.index_engine || 'AgentAPIGate Authority & Hiring Index'}` +
        (rateLimit && rateLimit.remaining !== null
          ? `  ·  Quota: ${rateLimit.remaining}/${rateLimit.limit} left this hour`
          : '')
    )
  );
  lines.push(rule);

  // Section 1: Authority & Backlink Graph
  lines.push(c.bold(c.cyan('1. AUTHORITY & BACKLINK GRAPH')));
  if (v) {
    const colA = p.domain;
    const colB = v.domain;
    const wLabel = 24;
    const wCol = 24;
    lines.push(
      `  ${c.dim(padRight('Metric', wLabel))} ${c.bold(padRight(colA, wCol))} ${c.bold(colB)}`
    );
    lines.push(
      `  ${padRight('Authority Score (0-100)', wLabel)} ${c.green(padRight(`${p.authority.authority_score}/100  ${progressBar(p.authority.authority_score, 100, 10)}`, wCol))} ${c.cyan(`${v.authority.authority_score}/100  ${progressBar(v.authority.authority_score, 100, 10)}`)}`
    );
    lines.push(
      `  ${padRight('Global Web Rank', wLabel)} ${padRight(fmtRank(p.authority.global_rank), wCol)} ${fmtRank(v.authority.global_rank)}`
    );
    lines.push(
      `  ${padRight('Referring Domains', wLabel)} ${padRight(fmtNum(p.authority.referring_domains_total), wCol)} ${fmtNum(v.authority.referring_domains_total)}`
    );
    lines.push(
      `  ${padRight('Backlinks Estimate', wLabel)} ${padRight(fmtNum(p.authority.backlinks_total_estimate), wCol)} ${fmtNum(v.authority.backlinks_total_estimate)}`
    );
  } else {
    lines.push(
      `  Authority Score   : ${c.green(`${p.authority.authority_score}/100`)}  ${c.green(progressBar(p.authority.authority_score, 100, 20))}`
    );
    lines.push(`  Global Web Rank   : ${fmtRank(p.authority.global_rank)}`);
    lines.push(`  Referring Domains : ${fmtNum(p.authority.referring_domains_total)}`);
    lines.push(`  Backlinks Est.    : ${fmtNum(p.authority.backlinks_total_estimate)}`);
  }

  for (const snap of v ? [p, v] : [p]) {
    const refs = snap.authority.top_referring_domains || [];
    const listStr =
      refs.length > 0
        ? refs.map((r) => `${r.source_domain}(${r.authority_score})`).join(', ')
        : 'None indexed yet';
    lines.push(`  ${c.dim(`Top-5 Refs [${snap.domain}]:`)} ${listStr}`);
  }

  lines.push(rule);

  // Section 2: ATS Hiring Velocity & Roadmap Signals
  lines.push(c.bold(c.cyan('2. ATS HIRING RADAR & ROADMAP SIGNALS')));
  for (const snap of v ? [p, v] : [p]) {
    const h = snap.hiring_radar;
    const atsLabel =
      h.ats_platforms_detected && h.ats_platforms_detected.length > 0
        ? h.ats_platforms_detected.join(', ')
        : 'None detected';
    lines.push(
      `  ${c.bold(snap.domain)}  —  ${c.yellow(`${fmtNum(h.active_openings_total)} active openings`)} ${c.dim(`[ATS: ${atsLabel}]`)}`
    );
    lines.push(`    Mix   : ${formatDeptSummary(h.department_breakdown)}`);
    lines.push(`    Brief : ${c.white(h.roadmap_signal_brief)}`);
    const openings = h.top_openings || [];
    if (openings.length > 0) {
      lines.push(`    ${c.dim('Top-5 Roles:')}`);
      for (const job of openings) {
        const meta = [job.department, job.location, job.salary_range].filter(Boolean).join(' · ');
        lines.push(`      • ${truncate(job.title, 48)} ${c.dim(`(${truncate(meta, 38)})`)}`);
      }
    }
  }

  // Section 3: Head-to-head highlights
  if (Array.isArray(payload.comparison_highlights) && payload.comparison_highlights.length > 0) {
    lines.push(rule);
    lines.push(c.bold(c.cyan('3. HEAD-TO-HEAD TAKEAWAYS')));
    for (const item of payload.comparison_highlights) {
      lines.push(`  ${c.orange('▸')} ${item}`);
    }
  }

  // Optional Section 4: --deep enrichment
  if (deep) {
    lines.push(rule);
    lines.push(c.bold(c.green('4. DEEP INTELLIGENCE (--deep via AGENTAPIGATE_API_KEY)')));
    for (const [dom, info] of Object.entries(deep)) {
      lines.push(`  ${c.bold(dom)}:`);
      if (info.referring_domains_extended?.length) {
        const extras = info.referring_domains_extended
          .slice(0, 10)
          .map((r) => `${r.source_domain}(${r.authority_score})`)
          .join(', ');
        lines.push(`    Extended Refs (${info.referring_domains_extended.length}): ${extras}`);
      }
      if (info.openings_extended?.length) {
        lines.push(`    Extended Roles (${info.openings_extended.length}):`);
        for (const j of info.openings_extended.slice(0, 5)) {
          lines.push(`      • ${truncate(j.title, 52)} ${c.dim(`(${j.location} · ${j.ats_platform})`)}`);
        }
      }
      if (info.live_web_mentions?.length) {
        lines.push(`    Live Web Signals (${info.live_web_mentions.length}):`);
        for (const m of info.live_web_mentions.slice(0, 3)) {
          lines.push(`      • ${truncate(m.title, 54)} ${c.dim(m.url)}`);
        }
      }
      if (info.warnings?.length) {
        lines.push(`    ${c.dim(`Notes: ${info.warnings.join('; ')}`)}`);
      }
    }
  }

  // Clean 3-line footer
  lines.push(rule);
  if (deepRequestedWithoutKey) {
    lines.push(
      `  ${c.yellow('Tip (--deep):')} Set ${c.bold('AGENTAPIGATE_API_KEY')} to unlock full backlink pagination, live SERP & ad intelligence.`
    );
    lines.push(`  Export key : ${c.cyan('export AGENTAPIGATE_API_KEY="aag_live_..."')}`);
    lines.push(`  Get free key (10s): ${c.cyan(payload.deep_unlock?.signup_url || SIGNUP_URL)}`);
  } else {
    lines.push(
      `  ${c.dim('Want full referring domains, live Google SERP, Ads creatives & TikTok/YouTube transcripts?')}`
    );
    lines.push(
      `  Run with ${c.bold('--deep')} + ${c.bold('AGENTAPIGATE_API_KEY')}  →  ${c.cyan(payload.deep_unlock?.signup_url || SIGNUP_URL)}`
    );
    lines.push(
      `  ${c.dim('Install as AI Agent Skill: npx skills add agentapigate/domain-xray')}`
    );
  }
  lines.push('');

  return lines.join('\n');
}

export function renderMarkdownReport(payload, { deep = null, deepRequestedWithoutKey = false } = {}) {
  const p = payload.primary;
  const v = payload.versus || null;
  const lines = [];

  lines.push(
    v
      ? `# Domain X-Ray: \`${p.domain}\` vs \`${v.domain}\``
      : `# Domain X-Ray: \`${p.domain}\``
  );
  lines.push('');
  lines.push(
    `> Powered by **${payload.index_engine || 'AgentAPIGate Authority & Hiring Index'}** · Reproduce locally: \`npx domain-xray ${p.domain}${v ? ` --vs ${v.domain}` : ''}\``
  );
  lines.push('');

  // Comparison Table
  lines.push('## Authority & Hiring Overview');
  lines.push('');
  if (v) {
    lines.push(`| Metric | \`${p.domain}\` | \`${v.domain}\` |`);
    lines.push('| :--- | ---: | ---: |');
    lines.push(`| **Authority Score (0–100)** | **${p.authority.authority_score}** | **${v.authority.authority_score}** |`);
    lines.push(`| **Global Web Rank** | ${fmtRank(p.authority.global_rank)} | ${fmtRank(v.authority.global_rank)} |`);
    lines.push(`| **Referring Domains** | ${fmtNum(p.authority.referring_domains_total)} | ${fmtNum(v.authority.referring_domains_total)} |`);
    lines.push(`| **Backlinks Estimate** | ${fmtNum(p.authority.backlinks_total_estimate)} | ${fmtNum(v.authority.backlinks_total_estimate)} |`);
    lines.push(`| **Active ATS Openings** | ${fmtNum(p.hiring_radar.active_openings_total)} | ${fmtNum(v.hiring_radar.active_openings_total)} |`);
    lines.push(
      `| **ATS Platforms** | ${p.hiring_radar.ats_platforms_detected.join(', ') || '—'} | ${v.hiring_radar.ats_platforms_detected.join(', ') || '—'} |`
    );
  } else {
    lines.push(`| Metric | \`${p.domain}\` |`);
    lines.push('| :--- | ---: |');
    lines.push(`| **Authority Score (0–100)** | **${p.authority.authority_score}** |`);
    lines.push(`| **Global Web Rank** | ${fmtRank(p.authority.global_rank)} |`);
    lines.push(`| **Referring Domains** | ${fmtNum(p.authority.referring_domains_total)} |`);
    lines.push(`| **Backlinks Estimate** | ${fmtNum(p.authority.backlinks_total_estimate)} |`);
    lines.push(`| **Active ATS Openings** | ${fmtNum(p.hiring_radar.active_openings_total)} |`);
    lines.push(`| **ATS Platforms** | ${p.hiring_radar.ats_platforms_detected.join(', ') || '—'} |`);
  }
  lines.push('');

  if (Array.isArray(payload.comparison_highlights) && payload.comparison_highlights.length > 0) {
    lines.push('## Key Takeaways');
    lines.push('');
    for (const h of payload.comparison_highlights) {
      lines.push(`- ${h}`);
    }
    lines.push('');
  }

  for (const snap of v ? [p, v] : [p]) {
    lines.push(`## \`${snap.domain}\` — Backlinks & Hiring Signals`);
    lines.push('');
    lines.push(`- **Roadmap Signal**: ${snap.hiring_radar.roadmap_signal_brief}`);
    lines.push(`- **Department Mix**: ${formatDeptSummary(snap.hiring_radar.department_breakdown)}`);
    const refs = snap.authority.top_referring_domains || [];
    if (refs.length > 0) {
      lines.push(
        `- **Top-5 Referring Domains**: ${refs.map((r) => `\`${r.source_domain}\` (${r.authority_score})`).join(', ')}`
      );
    }
    lines.push('');
    const openings = snap.hiring_radar.top_openings || [];
    if (openings.length > 0) {
      lines.push('| Role Title | Department | Location | ATS | Posted |');
      lines.push('| :--- | :--- | :--- | :--- | :--- |');
      for (const job of openings) {
        lines.push(
          `| ${job.title.replace(/\|/g, '/')} | ${job.department} | ${job.location}${job.salary_range ? ` (${job.salary_range})` : ''} | ${job.ats_platform} | ${job.posted_at || '—'} |`
        );
      }
      lines.push('');
    }
  }

  if (deep) {
    lines.push('## Deep Intelligence (`--deep`)');
    lines.push('');
    for (const [dom, info] of Object.entries(deep)) {
      lines.push(`### \`${dom}\``);
      if (info.referring_domains_extended?.length) {
        lines.push(
          `- **Extended Referring Domains**: ${info.referring_domains_extended.map((r) => `\`${r.source_domain}\` (${r.authority_score})`).join(', ')}`
        );
      }
      if (info.live_web_mentions?.length) {
        lines.push('- **Live Web Signals**:');
        for (const m of info.live_web_mentions) {
          lines.push(`  - [${m.title}](${m.url})`);
        }
      }
      lines.push('');
    }
  }

  lines.push('---');
  if (deepRequestedWithoutKey) {
    lines.push(
      `> **Note:** \`--deep\` requires \`AGENTAPIGATE_API_KEY\`. Get a free starter key in 10 seconds: ${payload.deep_unlock?.signup_url || SIGNUP_URL}`
    );
  } else {
    lines.push(
      `Unlock full referring-domain pagination, live Google SERP, Ads creatives & social transcripts via \`--deep\` + \`AGENTAPIGATE_API_KEY\` → [Get Free API Key](${payload.deep_unlock?.signup_url || SIGNUP_URL})`
    );
  }
  lines.push('');

  return lines.join('\n');
}

export function renderRateLimitError(err, useColor = true) {
  const c = makePalette(useColor);
  const mins = Math.max(1, Math.ceil((err.retryAfterSec || 3600) / 60));
  return [
    '',
    `${c.yellow('⚠')} ${c.bold('Hourly 0-Key Preview Limit Reached')} (${c.dim(err.code || 'FREE_PREVIEW_HOURLY_CAP')})`,
    `  ${err.message}`,
    `  Retry in ~${mins} min, or unlock 60 previews/hr + --deep mode right now:`,
    `    1. Get a free API key (10s, no card): ${c.cyan(err.signupUrl || SIGNUP_URL)}`,
    `    2. Export it: ${c.bold('export AGENTAPIGATE_API_KEY="aag_live_..."')}`,
    `    3. Re-run:    ${c.bold('npx domain-xray cursor.com --vs windsurf.com --deep')}`,
    '',
  ].join('\n');
}
