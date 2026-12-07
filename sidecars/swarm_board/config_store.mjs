import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join, resolve, sep } from 'node:path';

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MIME_TO_EXT = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
};
const EXT_TO_MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};
const SAFE_FILENAME_RE = /^[a-z0-9][a-z0-9._-]{0,120}\.(?:png|jpe?g|webp|gif|svg)$/i;
const DATA_URL_RE = /^data:(image\/[a-z0-9+.-]+);base64,([A-Za-z0-9+/=\s]+)$/i;
const VALID_COORDINATOR_ICONS = new Set([
  'auto',
  'gemini-pro-orchestrator',
  'gemini-pro-orchestrator-argon',
  'gemini-pro-orchestrator-neon',
]);

export function normalizeConfigModelId(raw) {
  if (typeof raw !== 'string') return '';
  let s = raw.trim().toLowerCase();
  if (!s) return '';
  const slash = s.lastIndexOf('/');
  if (slash !== -1) s = s.slice(slash + 1);
  s = s
    .replace(/[._\s()]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  s = s.replace(/-dropdown$/i, '');
  s = s
    .replace(/(^|-)extra-high($|-)/g, '$1xhigh$2')
    .replace(/(^|-)x-high($|-)/g, '$1xhigh$2')
    .replace(/(^|-)med($|-)/g, '$1medium$2');
  return s.replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}

export function resolveConfigDir(env = process.env, home = homedir()) {
  if (env.SWARM_ICONS_CONFIG_DIR) {
    return resolve(env.SWARM_ICONS_CONFIG_DIR);
  }
  if (env.ANTIGRAVITY_EXECUTABLE_DATA_DIR) {
    return join(resolve(env.ANTIGRAVITY_EXECUTABLE_DATA_DIR), 'swarm-neko-pack');
  }
  return join(home, '.gemini', 'config', 'swarm-neko-pack');
}

function configPath(configDir) {
  return join(configDir, 'config.json');
}

function customDir(configDir) {
  return join(configDir, 'custom');
}

function ensureDirs(configDir) {
  mkdirSync(customDir(configDir), { recursive: true });
}

function safeRemoveCustomFile(configDir, filename) {
  if (!filename || !SAFE_FILENAME_RE.test(filename)) return;
  const dir = resolve(customDir(configDir));
  const full = resolve(dir, basename(filename));
  if (!full.startsWith(dir + sep)) return;
  try {
    if (existsSync(full)) unlinkSync(full);
  } catch {
    // ignore cleanup error
  }
}

export function loadConfig(configDir) {
  const fallback = { enabled: true, coordinatorIcon: 'auto', models: {} };
  try {
    const raw = JSON.parse(readFileSync(configPath(configDir), 'utf-8'));
    const enabled = typeof raw?.enabled === 'boolean' ? raw.enabled : true;
    const rawCoord = typeof raw?.coordinatorIcon === 'string' ? raw.coordinatorIcon.trim().toLowerCase() : 'auto';
    const coordinatorIcon = VALID_COORDINATOR_ICONS.has(rawCoord) ? rawCoord : 'auto';
    const models = {};
    if (raw?.models && typeof raw.models === 'object') {
      for (const [key, val] of Object.entries(raw.models)) {
        const id = normalizeConfigModelId(key);
        if (!id || !val || typeof val !== 'object') continue;
        const entry = {};
        if (typeof val.awake === 'string' && SAFE_FILENAME_RE.test(val.awake)) {
          entry.awake = val.awake;
        }
        if (typeof val.sleep === 'string' && SAFE_FILENAME_RE.test(val.sleep)) {
          entry.sleep = val.sleep;
        }
        if (entry.awake || entry.sleep) {
          models[id] = entry;
        }
      }
    }
    return { enabled, coordinatorIcon, models };
  } catch {
    return fallback;
  }
}

function persistConfig(configDir, cfg) {
  ensureDirs(configDir);
  writeFileSync(configPath(configDir), JSON.stringify(cfg, null, 2) + '\n', 'utf-8');
  return cfg;
}

export function setEnabled(configDir, enabled) {
  const cfg = loadConfig(configDir);
  cfg.enabled = Boolean(enabled);
  return persistConfig(configDir, cfg);
}

export function setCoordinatorIcon(configDir, coordinatorIcon) {
  const val = typeof coordinatorIcon === 'string' ? coordinatorIcon.trim().toLowerCase() : '';
  if (!VALID_COORDINATOR_ICONS.has(val)) {
    throw new Error(`Invalid coordinator icon option: ${coordinatorIcon}`);
  }
  const cfg = loadConfig(configDir);
  cfg.coordinatorIcon = val;
  return persistConfig(configDir, cfg);
}

function decodeDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') {
    throw new Error('Image data must be a base64 data URL.');
  }
  const match = DATA_URL_RE.exec(dataUrl.trim());
  if (!match) {
    throw new Error('Unsupported image format. Use PNG, JPEG, WebP, GIF, or SVG.');
  }
  const mime = match[1].toLowerCase();
  const ext = MIME_TO_EXT[mime];
  if (!ext) {
    throw new Error(`Unsupported MIME type: ${mime}`);
  }
  const buf = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
  if (!buf.length) {
    throw new Error('Image file is empty.');
  }
  if (buf.length > MAX_IMAGE_BYTES) {
    throw new Error('Image exceeds 8 MiB limit.');
  }
  return { buf, ext };
}

export function saveModelIcons(configDir, { modelId, awakeDataUrl, sleepDataUrl } = {}) {
  const id = normalizeConfigModelId(modelId);
  if (!id) {
    throw new Error('A valid model ID is required (e.g. gpt-5-high).');
  }
  if (!awakeDataUrl && !sleepDataUrl) {
    throw new Error('Provide at least one icon image (awake or sleep).');
  }

  ensureDirs(configDir);
  const awakeDecoded = awakeDataUrl ? decodeDataUrl(awakeDataUrl) : null;
  const sleepDecoded = sleepDataUrl ? decodeDataUrl(sleepDataUrl) : null;

  const cfg = loadConfig(configDir);
  const prev = cfg.models[id] ? { ...cfg.models[id] } : {};
  const next = { ...prev };
  const stamp = `${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`;

  if (awakeDecoded) {
    const filename = `${id}-${stamp}${awakeDecoded.ext}`;
    writeFileSync(join(customDir(configDir), filename), awakeDecoded.buf);
    if (prev.awake && prev.awake !== filename) {
      safeRemoveCustomFile(configDir, prev.awake);
    }
    next.awake = filename;
  }

  if (sleepDecoded) {
    const filename = `${id}-sleep-${stamp}${sleepDecoded.ext}`;
    writeFileSync(join(customDir(configDir), filename), sleepDecoded.buf);
    if (prev.sleep && prev.sleep !== filename) {
      safeRemoveCustomFile(configDir, prev.sleep);
    }
    next.sleep = filename;
  }

  cfg.models[id] = next;
  return persistConfig(configDir, cfg);
}

export function deleteModelIcons(configDir, modelId, slot = 'all') {
  const id = normalizeConfigModelId(modelId);
  const cfg = loadConfig(configDir);
  const entry = cfg.models[id];
  if (!id || !entry) return cfg;

  if (slot === 'awake') {
    safeRemoveCustomFile(configDir, entry.awake);
    delete entry.awake;
  } else if (slot === 'sleep') {
    safeRemoveCustomFile(configDir, entry.sleep);
    delete entry.sleep;
  } else {
    safeRemoveCustomFile(configDir, entry.awake);
    safeRemoveCustomFile(configDir, entry.sleep);
    delete cfg.models[id];
  }

  if (cfg.models[id] && !cfg.models[id].awake && !cfg.models[id].sleep) {
    delete cfg.models[id];
  }

  return persistConfig(configDir, cfg);
}

export function resetConfig(configDir) {
  const dir = customDir(configDir);
  try {
    if (existsSync(dir)) {
      for (const file of readdirSync(dir)) {
        safeRemoveCustomFile(configDir, file);
      }
    }
  } catch {
    // ignore cleanup error
  }
  return persistConfig(configDir, { enabled: true, coordinatorIcon: 'auto', models: {} });
}

export function readCustomAsset(configDir, filename) {
  if (typeof filename !== 'string' || !SAFE_FILENAME_RE.test(filename)) {
    return null;
  }
  const dir = resolve(customDir(configDir));
  const full = resolve(dir, basename(filename));
  if (!full.startsWith(dir + sep) || !existsSync(full)) {
    return null;
  }
  const extMatch = /\.[a-z0-9]+$/i.exec(filename);
  const contentType = (extMatch && EXT_TO_MIME[extMatch[0].toLowerCase()]) || 'application/octet-stream';
  return {
    buffer: readFileSync(full),
    contentType,
  };
}
