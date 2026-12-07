import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { injectSwarmIconsHtml } from '../sidecars/swarm_board/inject.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

// Execute resolver.js in a browser-like global context (matching <script src="/swarm-icons/resolver.js">).
const sandbox = { globalThis: null };
sandbox.globalThis = sandbox;
vm.runInNewContext(
  readFileSync(join(ROOT, 'sidecars', 'swarm_board', 'resolver.js'), 'utf-8'),
  sandbox
);
const resolver = sandbox.SwarmIconResolver;
const ICONS_DIR = join(ROOT, 'assets', 'icons');

const EXPECTED_ICONS = [
  'claude-opus-5-5-low.png',
  'claude-opus-5-5-medium.png',
  'claude-opus-5-5-high.png',
  'claude-sonnet-5-5-low.png',
  'claude-sonnet-5-5-medium.png',
  'claude-sonnet-5-5-high.png',
  'gemini-4-carbon-low.png',
  'gemini-4-carbon-medium.png',
  'gemini-4-carbon-high.png',
  'gemini-4-hydrogen-low.png',
  'gemini-4-hydrogen-medium.png',
  'gemini-4-hydrogen-high.png',
  'gemini-4-hydrogen-xhigh.png',
  'gemini-4-neon-low.png',
  'gemini-4-neon-medium.png',
  'gemini-4-neon-high.png',
  'gemini-4-neon-xhigh.png',
  'gemini-pro-orchestrator.png',
  'gemini-pro-orchestrator-argon.png',
  'gemini-pro-orchestrator-neon.png',
];

const EXPECTED_SLEEP_ICONS = EXPECTED_ICONS.map((f) =>
  f.replace(/\.png$/i, '-sleep.png')
);
const ALL_EXPECTED_ICONS = [...EXPECTED_ICONS, ...EXPECTED_SLEEP_ICONS];

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// 1. Verify all 40 PNG assets (20 awake + 20 sleeping) in assets/icons/
const actualIcons = readdirSync(ICONS_DIR)
  .filter((f) => f.endsWith('.png'))
  .sort();
assert.deepEqual(
  actualIcons,
  [...ALL_EXPECTED_ICONS].sort(),
  'Exact 40 PNG icons (20 awake + 20 sleeping) must exist in assets/icons/'
);

for (const file of ALL_EXPECTED_ICONS) {
  const full = join(ICONS_DIR, file);
  const st = statSync(full);
  assert.ok(st.size > 0, `${file} must be non-empty`);
  const head = readFileSync(full).subarray(0, 8);
  assert.ok(head.equals(PNG_MAGIC), `${file} must have valid PNG magic header`);
}

// 2. Verify plugin.json and sidecar manifests
const pluginJson = JSON.parse(readFileSync(join(ROOT, 'plugin.json'), 'utf-8'));
const allowedPluginKeys = new Set([
  'name',
  'displayName',
  'description',
  'logo',
  'suggestedPrompts',
  'version',
  'author',
  'homepage',
  'repository',
  'disabled',
]);
for (const key of Object.keys(pluginJson)) {
  assert.ok(allowedPluginKeys.has(key), `Unexpected plugin.json field: ${key}`);
}
assert.equal(pluginJson.name, 'swarm');
assert.ok(existsSync(join(ROOT, pluginJson.logo)), 'plugin.json logo must exist');

const sidecarJson = JSON.parse(
  readFileSync(join(ROOT, 'sidecars', 'swarm_board', 'sidecar.json'), 'utf-8')
);
assert.equal(sidecarJson.command, 'node');
assert.deepEqual(sidecarJson.args, ['main.mjs']);
assert.equal(sidecarJson.has_web_ui, true);
assert.equal(sidecarJson.env?.SWARM_OVERVIEW, 'true');
assert.equal(sidecarJson.env?.SWARM_GRAPH_TAB, 'true');
assert.equal(sidecarJson.ui_config?.views?.[0]?.entrypoint, 'SIDECAR_UI_ENTRYPOINT_AUX_PANE');

const sidecarPkg = JSON.parse(
  readFileSync(join(ROOT, 'sidecars', 'swarm_board', 'package.json'), 'utf-8')
);
assert.equal(sidecarPkg.type, 'module');

// 3. Verify all 20 model IDs resolve across case, prefix, punctuation, and UI suffixes
for (const file of EXPECTED_ICONS) {
  const id = file.slice(0, -4);
  const prefix = id.startsWith('claude-') ? 'anthropic/' : 'google/';
  const variants = [
    id,
    id.toUpperCase(),
    `${prefix}${id}`,
    `models/${id}`,
    `${id}-dropdown`,
    id.replace(/-/g, '_'),
  ];
  for (const v of variants) {
    assert.equal(
      resolver.resolveModelIcon(v),
      file,
      `Expected "${v}" to resolve to "${file}"`
    );
  }
}

// Display-name normalization checks
assert.equal(
  resolver.resolveModelIcon('Gemini 4 Neon (Medium)'),
  'gemini-4-neon-medium.png'
);
assert.equal(
  resolver.resolveModelIcon('Claude Opus 5.5 (High)'),
  'claude-opus-5-5-high.png'
);
assert.equal(
  resolver.resolveModelIcon('Gemini 4 Hydrogen (Extra High)'),
  'gemini-4-hydrogen-xhigh.png'
);

// 4. Coordinator cases
assert.equal(
  resolver.resolveModelIcon('', { isCoordinator: true }),
  'gemini-pro-orchestrator.png'
);
assert.equal(
  resolver.resolveModelIcon(null, { role: 'coordinator' }),
  'gemini-pro-orchestrator.png'
);
assert.equal(
  resolver.resolveModelIcon('auto', { role: 'coordinator' }),
  'gemini-pro-orchestrator.png'
);
assert.equal(
  resolver.resolveModelIcon('google/gemini-pro-orchestrator-argon', { isCoordinator: true }),
  'gemini-pro-orchestrator-argon.png'
);
assert.equal(
  resolver.resolveModelIcon('GOOGLE/GEMINI-PRO-ORCHESTRATOR-NEON', { role: 'coordinator' }),
  'gemini-pro-orchestrator-neon.png'
);

// 5. Worker family fallbacks
assert.equal(
  resolver.resolveModelIcon('google/gemini-4-carbon'),
  'gemini-4-carbon-medium.png'
);
assert.equal(
  resolver.resolveModelIcon('anthropic/claude-opus-5-5-xhigh'),
  'claude-opus-5-5-high.png'
);
assert.equal(
  resolver.resolveModelIcon('anthropic/claude-sonnet-5-5-xhigh'),
  'claude-sonnet-5-5-high.png'
);
assert.equal(
  resolver.resolveModelIcon('gemini-4-hydrogen-extra-high'),
  'gemini-4-hydrogen-xhigh.png'
);
assert.equal(
  resolver.resolveModelIcon('google/gemini-4-neon-med'),
  'gemini-4-neon-medium.png'
);

// 6. Unknown / unmapped worker models fall back to null (default bee)
assert.equal(resolver.resolveModelIcon('openai/gpt-4o'), null);
assert.equal(resolver.resolveModelIcon('unknown-model'), null);
assert.equal(resolver.resolveModelIcon(''), null);
assert.equal(resolver.resolveModelIcon(undefined), null);

// 6b. Sleep mode resolution across all 20 models, states, coordinator & fallbacks
for (const file of EXPECTED_ICONS) {
  const id = file.slice(0, -4);
  const sleepFile = file.replace(/\.png$/i, '-sleep.png');
  assert.equal(
    resolver.resolveModelIcon(id, { sleeping: true }),
    sleepFile,
    `Expected "${id}" (sleeping) to resolve to "${sleepFile}"`
  );
  assert.equal(
    resolver.resolveModelIcon(id, { status: 'idle' }),
    sleepFile,
    `Expected "${id}" (idle) to resolve to "${sleepFile}"`
  );
  assert.equal(
    resolver.resolveModelIcon(id, { status: 'working' }),
    file,
    `Expected "${id}" (working) to resolve to awake "${file}"`
  );
}
assert.equal(
  resolver.resolveModelIcon('', { isCoordinator: true, status: 'sleeping' }),
  'gemini-pro-orchestrator-sleep.png'
);
assert.equal(
  resolver.resolveModelIcon('google/gemini-4-neon-med', { idle: true }),
  'gemini-4-neon-medium-sleep.png'
);
assert.equal(
  resolver.resolveModelIcon('openai/gpt-4o', { sleeping: true }),
  null
);

// 6c. Swarm bee state machine coverage (parked, landed, killed, retired, needs_you, waiting_on, needs)
for (const sleepOpts of [
  { status: 'parked' },
  { state: 'parked' },
  { state: 'landed' },
  { status: 'killed' },
  { status: 'retired' },
  { killed: true },
]) {
  assert.equal(
    resolver.resolveModelIcon('gemini-4-neon-medium', sleepOpts),
    'gemini-4-neon-medium-sleep.png',
    `Expected worker with ${JSON.stringify(sleepOpts)} to sleep`
  );
  assert.equal(
    resolver.resolveModelIcon('', { isCoordinator: true, ...sleepOpts }),
    'gemini-pro-orchestrator-sleep.png',
    `Expected coordinator with ${JSON.stringify(sleepOpts)} to sleep`
  );
}

for (const activeOpts of [
  { state: 'needs_you' },
  { state: 'waiting_on' },
  { state: 'needs' },
]) {
  assert.equal(
    resolver.resolveModelIcon('claude-opus-5-5-high', activeOpts),
    'claude-opus-5-5-high.png',
    `Expected worker with ${JSON.stringify(activeOpts)} to stay awake`
  );
  assert.equal(
    resolver.resolveModelIcon('', { isCoordinator: true, ...activeOpts }),
    'gemini-pro-orchestrator.png',
    `Expected coordinator with ${JSON.stringify(activeOpts)} to stay awake`
  );
}

// 7. HTML injection tests
const sampleHtml = `<!DOCTYPE html>
<html>
<head>
  <link rel="stylesheet" href="/hive.css">
</head>
<body>
  <script src="/hive.js"></script>
  <script src="/app.js"></script>
</body>
</html>`;

const injected = injectSwarmIconsHtml(sampleHtml);
assert.ok(injected.includes('<link rel="stylesheet" href="/swarm-icons/icons.css">'));
assert.ok(injected.includes('<script src="/swarm-icons/resolver.js"></script>'));
assert.ok(injected.includes('<script src="/swarm-icons/override.js"></script>'));

const hiveIdx = injected.indexOf('/hive.js');
const resIdx = injected.indexOf('/swarm-icons/resolver.js');
const ovrIdx = injected.indexOf('/swarm-icons/override.js');
const appIdx = injected.indexOf('/app.js');
assert.ok(hiveIdx < resIdx && resIdx < ovrIdx && ovrIdx < appIdx, 'Scripts must load after hive.js and before app.js');
assert.equal(injectSwarmIconsHtml(injected), injected, 'HTML injection must be idempotent');

const builtinIndexPath = join(
  homedir(),
  '.gemini',
  'antigravity',
  'builtin',
  'plugins',
  'swarm',
  'sidecars',
  'swarm_board',
  'index.html'
);
if (existsSync(builtinIndexPath)) {
  const realHtml = readFileSync(builtinIndexPath, 'utf-8');
  const realInjected = injectSwarmIconsHtml(realHtml);
  const rHive = realInjected.indexOf('/hive.js');
  const rRes = realInjected.indexOf('/swarm-icons/resolver.js');
  const rOvr = realInjected.indexOf('/swarm-icons/override.js');
  const rApp = realInjected.indexOf('/app.js');
  assert.ok(rHive !== -1 && rRes > rHive && rOvr > rRes && rApp > rOvr, 'Real builtin index.html injection order must be valid');
}

console.log(
  `PASS: Verified ${ALL_EXPECTED_ICONS.length} PNG assets (${EXPECTED_ICONS.length} awake + ${EXPECTED_SLEEP_ICONS.length} sleeping), manifests, all model IDs, coordinator & worker fallbacks, and HTML injection.`
);
