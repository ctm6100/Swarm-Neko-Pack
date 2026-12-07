import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';

const CSS_TAG = '<link rel="stylesheet" href="/swarm-icons/icons.css">';
const SCRIPT_TAGS =
  '<script src="/swarm-icons/resolver.js"></script>\n' +
  '  <script src="/swarm-icons/override.js"></script>\n' +
  '  <script src="/swarm-icons/config_ui.js"></script>';

/**
 * Injects the custom icon stylesheet and scripts into Swarm's index.html.
 * Idempotent: returns html untouched if already injected.
 */
export function injectSwarmIconsHtml(html) {
  if (typeof html !== 'string' || !html) return html;
  if (html.includes('/swarm-icons/override.js')) return html;

  let out = html;
  if (/<\/head>/i.test(out)) {
    out = out.replace(/<\/head>/i, `  ${CSS_TAG}\n</head>`);
  } else {
    out = `${CSS_TAG}\n${out}`;
  }

  const hiveScriptRe = /<script\s+src=["']\/hive\.js["']\s*><\/script>/i;
  const appScriptRe = /<script\s+src=["']\/app\.js["']\s*><\/script>/i;
  if (hiveScriptRe.test(out)) {
    out = out.replace(hiveScriptRe, (match) => `${match}\n  ${SCRIPT_TAGS}`);
  } else if (appScriptRe.test(out)) {
    out = out.replace(appScriptRe, (match) => `${SCRIPT_TAGS}\n  ${match}`);
  } else if (/<\/body>/i.test(out)) {
    out = out.replace(/<\/body>/i, `  ${SCRIPT_TAGS}\n</body>`);
  } else {
    out = `${out}\n${SCRIPT_TAGS}`;
  }

  return out;
}

/**
 * Resolves the built-in swarm_board/main.mjs shipped with Antigravity.
 */
export function findBuiltinSwarmBoard(env = process.env, home = homedir()) {
  const candidates = [];

  if (env.SWARM_BUILTIN_BOARD_DIR) {
    candidates.push(join(resolve(env.SWARM_BUILTIN_BOARD_DIR), 'main.mjs'));
  }

  if (env.ANTIGRAVITY_SIDECAR_APP_DATA_DIR) {
    candidates.push(
      join(
        resolve(env.ANTIGRAVITY_SIDECAR_APP_DATA_DIR),
        'builtin',
        'plugins',
        'swarm',
        'sidecars',
        'swarm_board',
        'main.mjs'
      )
    );
  }

  if (env.ANTIGRAVITY_EXECUTABLE_DATA_DIR) {
    for (let d = resolve(env.ANTIGRAVITY_EXECUTABLE_DATA_DIR); d !== dirname(d); d = dirname(d)) {
      if (basename(d) === 'sidecar_data') {
        candidates.push(
          join(dirname(d), 'builtin', 'plugins', 'swarm', 'sidecars', 'swarm_board', 'main.mjs')
        );
        break;
      }
    }
  }

  for (const variant of ['antigravity', 'antigravity-ide', 'antigravity-cli']) {
    candidates.push(
      join(home, '.gemini', variant, 'builtin', 'plugins', 'swarm', 'sidecars', 'swarm_board', 'main.mjs')
    );
  }

  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }

  throw new Error(
    `Could not locate built-in Swarm sidecar main.mjs. Checked:\n${candidates.map((c) => `  - ${c}`).join('\n')}`
  );
}
