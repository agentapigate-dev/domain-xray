import { getHelpText, parseArgs, PKG_VERSION } from './args.mjs';
import { DomainXrayApiError, fetchXrayPreview } from './api.mjs';
import { fetchDeepEnrichment } from './deep.mjs';
import { renderMarkdownReport, renderRateLimitError, renderTerminalReport } from './render.mjs';

export async function runCli(
  argv,
  {
    stdout = process.stdout,
    stderr = process.stderr,
    env = process.env,
    fetchImpl = globalThis.fetch,
    isTTY = Boolean(process.stdout && process.stdout.isTTY),
  } = {}
) {
  const opts = parseArgs(argv);

  if (opts.version) {
    stdout.write(`${PKG_VERSION}\n`);
    return 0;
  }

  if (opts.help) {
    stdout.write(`${getHelpText()}\n`);
    return 0;
  }

  if (opts.error) {
    stderr.write(`Error: ${opts.error}\n`);
    return 2;
  }

  const useColor =
    opts.color === true
      ? true
      : opts.color === false
        ? false
        : Boolean(isTTY && !env.NO_COLOR && env.TERM !== 'dumb');

  const apiKey = (env.AGENTAPIGATE_API_KEY || '').trim() || null;

  let previewRes;
  try {
    previewRes = await fetchXrayPreview(
      {
        domain: opts.domain,
        vs: opts.vs,
        apiBase: opts.apiBase,
        apiKey,
      },
      fetchImpl
    );
  } catch (err) {
    if (err instanceof DomainXrayApiError && err.status === 429) {
      if (opts.json) {
        stdout.write(`${JSON.stringify(err.payload || { ok: false, error: { code: err.code, message: err.message, signup_url: err.signupUrl } }, null, 2)}\n`);
      } else {
        stderr.write(renderRateLimitError(err, useColor));
      }
      return 3;
    }
    const msg = err instanceof Error ? err.message : String(err);
    stderr.write(`Error: ${msg}\n`);
    return 1;
  }

  let deep = null;
  let deepRequestedWithoutKey = false;
  if (opts.deep) {
    if (apiKey) {
      const targetDomains = [opts.domain, ...(opts.vs ? [opts.vs] : [])];
      deep = await fetchDeepEnrichment(
        { domains: targetDomains, apiKey, apiBase: opts.apiBase },
        fetchImpl
      );
    } else {
      deepRequestedWithoutKey = true;
    }
  }

  if (opts.json) {
    const out = deep
      ? { ...previewRes.data, deep }
      : previewRes.data;
    stdout.write(`${JSON.stringify(out, null, 2)}\n`);
    return 0;
  }

  if (opts.markdown) {
    stdout.write(
      renderMarkdownReport(previewRes.data, { deep, deepRequestedWithoutKey })
    );
    return 0;
  }

  stdout.write(
    renderTerminalReport(previewRes.data, {
      useColor,
      rateLimit: previewRes.rateLimit,
      deep,
      deepRequestedWithoutKey,
    })
  );
  return 0;
}
