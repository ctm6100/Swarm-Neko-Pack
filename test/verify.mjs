import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import {
  deleteModelIcons,
  loadConfig,
  readCustomAsset,
  resetConfig,
  saveModelIcons,
  setCoordinatorIcon,
  setEnabled,
} from '../sidecars/swarm_board/config_store.mjs';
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
  'gemini-4-krypton-low.png',
  'gemini-4-krypton-medium.png',
  'gemini-4-krypton-high.png',
  'gemini-4-krypton-xhigh.png',
  'gemini-4-neon-low.png',
  'gemini-4-neon-medium.png',
  'gemini-4-neon-high.png',
  'gemini-4-neon-xhigh.png',
  'gemini-4-neon-r-xhigh.png',
  'gemini-helium-low.png',
  'gemini-helium-medium.png',
  'gemini-helium-high.png',
  'gemini-helium-xhigh.png',
  'gemini-pro-orchestrator.png',
  'gemini-pro-orchestrator-argon.png',
  'gemini-pro-orchestrator-neon.png',
];

const EXPECTED_SLEEP_ICONS = EXPECTED_ICONS.map((f) =>
  f.replace(/\.png$/i, '-sleep.png')
);
const ALL_EXPECTED_ICONS = [...EXPECTED_ICONS, ...EXPECTED_SLEEP_ICONS];

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// 1. Verify all 58 PNG assets (29 awake + 29 sleeping) in assets/icons/
const actualIcons = readdirSync(ICONS_DIR)
  .filter((f) => f.endsWith('.png'))
  .sort();
assert.deepEqual(
  actualIcons,
  [...ALL_EXPECTED_ICONS].sort(),
  'Exact 58 PNG icons (29 awake + 29 sleeping) must exist in assets/icons/'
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

// 3. Verify all 29 model IDs resolve across case, prefix, punctuation, and UI suffixes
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
assert.equal(
  resolver.resolveModelIcon('google/gemini-4-krypton'),
  'gemini-4-krypton-medium.png'
);
assert.equal(
  resolver.resolveModelIcon('Gemini 4 Krypton (Extra High)'),
  'gemini-4-krypton-xhigh.png'
);
assert.equal(
  resolver.resolveModelIcon('Gemini 4 Neon-R (Extra High)'),
  'gemini-4-neon-r-xhigh.png'
);
assert.equal(
  resolver.resolveModelIcon('google/gemini-4-neon-r-xhigh', { status: 'parked' }),
  'gemini-4-neon-r-xhigh-sleep.png'
);
assert.equal(
  resolver.resolveModelIcon('gemini-4-neon-r'),
  'gemini-4-neon-r-xhigh.png'
);
assert.equal(
  resolver.resolveModelIcon('google/gemini-4-neon-r', { status: 'parked' }),
  'gemini-4-neon-r-xhigh-sleep.png'
);
assert.equal(
  resolver.resolveModelIcon('gemini-helium'),
  'gemini-helium-medium.png'
);
assert.equal(
  resolver.resolveModelIcon('google/gemini-helium-high'),
  'gemini-helium-high.png'
);
assert.equal(
  resolver.resolveModelIcon('gemini-4-helium-xhigh'),
  'gemini-helium-xhigh.png'
);
assert.equal(
  resolver.resolveModelIcon('Gemini Helium (Extra High)'),
  'gemini-helium-xhigh.png'
);
assert.equal(
  resolver.resolveModelIcon('gemini-helium-high', { status: 'parked' }),
  'gemini-helium-high-sleep.png'
);

// 6. Unknown / unmapped worker models fall back to null (default bee)
assert.equal(resolver.resolveModelIcon('openai/gpt-4o'), null);
assert.equal(resolver.resolveModelIcon('unknown-model'), null);
assert.equal(resolver.resolveModelIcon(''), null);
assert.equal(resolver.resolveModelIcon(undefined), null);

// 6b. Sleep mode resolution across all 29 models, states, coordinator & fallbacks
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
assert.ok(injected.includes('<script src="/swarm-icons/config_ui.js"></script>'));

const hiveIdx = injected.indexOf('/hive.js');
const resIdx = injected.indexOf('/swarm-icons/resolver.js');
const ovrIdx = injected.indexOf('/swarm-icons/override.js');
const cfgIdx = injected.indexOf('/swarm-icons/config_ui.js');
const appIdx = injected.indexOf('/app.js');
assert.ok(
  hiveIdx < resIdx && resIdx < ovrIdx && ovrIdx < cfgIdx && cfgIdx < appIdx,
  'Scripts must load after hive.js and before app.js'
);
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

// 8. Persistent config store & custom model / enable-disable resolution tests
const tmpCfgDir = mkdtempSync(join(tmpdir(), 'swarm-neko-cfg-'));
try {
  assert.deepEqual(loadConfig(tmpCfgDir), { enabled: true, coordinatorIcon: 'auto', models: {} });

  const disabledCfg = setEnabled(tmpCfgDir, false);
  assert.equal(disabledCfg.enabled, false);
  assert.equal(loadConfig(tmpCfgDir).enabled, false);

  resolver.setUserConfig(disabledCfg);
  assert.equal(resolver.resolveModelIcon('gemini-4-neon-medium'), null);
  assert.equal(resolver.resolveModelIcon('', { isCoordinator: true }), null);

  setEnabled(tmpCfgDir, true);
  const tinyPngDataUrl =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

  const addedCfg = saveModelIcons(tmpCfgDir, {
    modelId: 'openai/gpt-5-high',
    awakeDataUrl: tinyPngDataUrl,
    sleepDataUrl: tinyPngDataUrl,
  });
  assert.ok(addedCfg.models['gpt-5-high']?.awake);
  assert.ok(addedCfg.models['gpt-5-high']?.sleep);

  // Rapid consecutive overwrite produces distinct immutable filenames and cleans up previous file
  const firstAwake = addedCfg.models['gpt-5-high'].awake;
  const overwrittenCfg = saveModelIcons(tmpCfgDir, {
    modelId: 'openai/gpt-5-high',
    awakeDataUrl: tinyPngDataUrl,
  });
  assert.notEqual(overwrittenCfg.models['gpt-5-high'].awake, firstAwake);
  assert.equal(readCustomAsset(tmpCfgDir, firstAwake), null);

  const asset = readCustomAsset(tmpCfgDir, overwrittenCfg.models['gpt-5-high'].awake);
  assert.ok(asset && asset.contentType === 'image/png' && asset.buffer.subarray(0, 8).equals(PNG_MAGIC));
  assert.equal(readCustomAsset(tmpCfgDir, '../config.json'), null);

  const overrideCfg = saveModelIcons(tmpCfgDir, {
    modelId: 'gemini-4-neon-medium',
    awakeDataUrl: tinyPngDataUrl,
  });
  const awakeOnlyCustom = saveModelIcons(tmpCfgDir, {
    modelId: 'deepseek-r1',
    awakeDataUrl: tinyPngDataUrl,
  });
  resolver.setUserConfig(awakeOnlyCustom);

  // Overridden built-in: custom awake, built-in sleep
  assert.equal(
    resolver.resolveModelIcon('gemini-4-neon-medium', { status: 'working' }),
    `custom/${overrideCfg.models['gemini-4-neon-medium'].awake}`
  );
  assert.equal(
    resolver.resolveModelIcon('gemini-4-neon-medium', { status: 'parked' }),
    'gemini-4-neon-medium-sleep.png'
  );
  // New custom model with both awake and sleep
  assert.equal(
    resolver.resolveModelIcon('openai/gpt-5-high', { status: 'working' }),
    `custom/${overwrittenCfg.models['gpt-5-high'].awake}`
  );
  assert.equal(
    resolver.resolveModelIcon('openai/gpt-5-high', { status: 'parked' }),
    `custom/${overwrittenCfg.models['gpt-5-high'].sleep}`
  );
  // New custom model with awake only falls back to awake when sleeping
  assert.equal(
    resolver.resolveModelIcon('deepseek-r1', { status: 'parked' }),
    `custom/${awakeOnlyCustom.models['deepseek-r1'].awake}`
  );
  assert.equal(
    resolver.toAssetUrl(`custom/${overwrittenCfg.models['gpt-5-high'].awake}`),
    `/swarm-icons/custom?file=${encodeURIComponent(overwrittenCfg.models['gpt-5-high'].awake)}`
  );

  // Delete sleep slot, then full model
  const afterSlotDel = deleteModelIcons(tmpCfgDir, 'gpt-5-high', 'sleep');
  assert.ok(afterSlotDel.models['gpt-5-high']?.awake);
  assert.equal(afterSlotDel.models['gpt-5-high']?.sleep, undefined);

  const afterFullDel = deleteModelIcons(tmpCfgDir, 'gpt-5-high', 'all');
  assert.equal(afterFullDel.models['gpt-5-high'], undefined);

  // Coordinator icon override (e.g. Orchestrator Neon while Swarm reports Executor model)
  const coordCfg = setCoordinatorIcon(tmpCfgDir, 'gemini-pro-orchestrator-neon');
  assert.equal(coordCfg.coordinatorIcon, 'gemini-pro-orchestrator-neon');
  resolver.setUserConfig(coordCfg);
  assert.equal(
    resolver.resolveModelIcon('gemini-4-hydrogen-high', { isCoordinator: true, status: 'working' }),
    'gemini-pro-orchestrator-neon.png'
  );
  assert.equal(
    resolver.resolveModelIcon('gemini-4-hydrogen-high', { isCoordinator: true, status: 'parked' }),
    'gemini-pro-orchestrator-neon-sleep.png'
  );
  // Worker on same Executor model is unaffected by coordinatorIcon setting
  assert.equal(
    resolver.resolveModelIcon('gemini-4-hydrogen-high', { role: 'worker', status: 'working' }),
    'gemini-4-hydrogen-high.png'
  );
  assert.throws(
    () => setCoordinatorIcon(tmpCfgDir, 'not-an-orchestrator'),
    /Invalid coordinator icon/
  );

  // Reset all settings & custom uploaded icons back to default
  setEnabled(tmpCfgDir, false);
  const resetResult = resetConfig(tmpCfgDir);
  assert.deepEqual(resetResult, { enabled: true, coordinatorIcon: 'auto', models: {} });
  assert.deepEqual(loadConfig(tmpCfgDir), { enabled: true, coordinatorIcon: 'auto', models: {} });
  assert.equal(readCustomAsset(tmpCfgDir, awakeOnlyCustom.models['deepseek-r1'].awake), null);

  assert.throws(
    () => saveModelIcons(tmpCfgDir, { modelId: 'bad', awakeDataUrl: 'data:text/plain;base64,aGk=' }),
    /Unsupported image format/
  );

  // Dual upload failure atomicity: valid awake + invalid sleep must not clobber existing icon
  const atomicSeed = saveModelIcons(tmpCfgDir, {
    modelId: 'ollama/llama3:8b',
    awakeDataUrl: tinyPngDataUrl,
  });
  const seedFile = atomicSeed.models['llama38b']?.awake;
  assert.ok(seedFile, 'Special chars like ":" must normalize consistently in config_store');
  assert.throws(
    () =>
      saveModelIcons(tmpCfgDir, {
        modelId: 'ollama/llama3:8b',
        awakeDataUrl: tinyPngDataUrl,
        sleepDataUrl: 'data:text/plain;base64,aGk=',
      }),
    /Unsupported image format/
  );
  assert.equal(loadConfig(tmpCfgDir).models['llama38b']?.awake, seedFile);
  assert.ok(readCustomAsset(tmpCfgDir, seedFile), 'Previous awake file must remain intact on failed dual upload');
  resolver.setUserConfig(loadConfig(tmpCfgDir));
  assert.equal(
    resolver.resolveModelIcon('ollama/llama3:8b', { status: 'working' }),
    `custom/${seedFile}`,
    'resolver.js must normalize special chars identically to config_store.mjs'
  );

  resolver.setUserConfig({ enabled: true, models: {} });
} finally {
  rmSync(tmpCfgDir, { recursive: true, force: true });
}

console.log(
  `PASS: Verified ${ALL_EXPECTED_ICONS.length} PNG assets (${EXPECTED_ICONS.length} awake + ${EXPECTED_SLEEP_ICONS.length} sleeping), manifests, config store, custom models, enable/disable toggle, all model IDs, coordinator & worker fallbacks, and HTML injection.`
);
