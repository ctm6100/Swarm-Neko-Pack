(function (root) {
  'use strict';

  const ICON_FILES = [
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

  const SLEEP_ICON_FILES = ICON_FILES.map((file) =>
    file.replace(/\.png$/i, '-sleep.png')
  );

  const SLEEP_ICON_SET = new Set(SLEEP_ICON_FILES);

  const EXACT_BY_ID = new Map(
    ICON_FILES.map((file) => [file.slice(0, -4), file])
  );

  const SLEEP_STATES = new Set([
    'sleep',
    'sleeping',
    'asleep',
    'idle',
    'inactive',
    'standby',
    'waiting',
    'paused',
    'stopped',
    'done',
    'completed',
    'offline',
    'resting',
    'zzz',
    'parked',
    'landed',
    'killed',
    'retired',
  ]);

  const ACTIVE_STATES = new Set([
    'active',
    'working',
    'running',
    'busy',
    'thinking',
    'streaming',
    'in_progress',
    'in-progress',
    'executing',
    'awake',
    'needs_you',
    'waiting_on',
    'needs',
  ]);

  function isSleepingState(stateOrOpts) {
    if (typeof stateOrOpts === 'boolean') return stateOrOpts;
    if (typeof stateOrOpts === 'string') {
      const s = stateOrOpts.trim().toLowerCase();
      if (!s) return false;
      if (ACTIVE_STATES.has(s)) return false;
      return SLEEP_STATES.has(s);
    }
    if (!stateOrOpts || typeof stateOrOpts !== 'object') return false;
    if (typeof stateOrOpts.sleeping === 'boolean') return stateOrOpts.sleeping;
    if (typeof stateOrOpts.isSleeping === 'boolean') return stateOrOpts.isSleeping;
    if (typeof stateOrOpts.is_sleeping === 'boolean') return stateOrOpts.is_sleeping;
    if (typeof stateOrOpts.idle === 'boolean') return stateOrOpts.idle;
    if (typeof stateOrOpts.isIdle === 'boolean') return stateOrOpts.isIdle;
    if (typeof stateOrOpts.is_idle === 'boolean') return stateOrOpts.is_idle;
    if (stateOrOpts.killed === true) return true;
    if (typeof stateOrOpts.busy === 'boolean') return !stateOrOpts.busy;
    if (typeof stateOrOpts.working === 'boolean') return !stateOrOpts.working;
    if (typeof stateOrOpts.active === 'boolean') return !stateOrOpts.active;
    const raw =
      stateOrOpts.state ||
      stateOrOpts.status ||
      stateOrOpts.phase ||
      stateOrOpts.activity ||
      '';
    return isSleepingState(String(raw));
  }

  function toSleepIcon(file) {
    if (!file || typeof file !== 'string') return null;
    if (file.endsWith('-sleep.png')) {
      return SLEEP_ICON_SET.has(file) ? file : null;
    }
    const sleepFile = file.replace(/\.png$/i, '-sleep.png');
    return SLEEP_ICON_SET.has(sleepFile) ? sleepFile : file;
  }

  function normalizeModelId(raw) {
    if (typeof raw !== 'string') return '';
    let s = raw.trim().toLowerCase();
    if (!s) return '';
    // Strip any provider/namespace prefix such as "google/", "anthropic/", "models/".
    const slash = s.lastIndexOf('/');
    if (slash !== -1) s = s.slice(slash + 1);
    s = s
      .replace(/[._\s()]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');
    // Strip Antigravity UI selector suffix if present.
    s = s.replace(/-dropdown$/i, '');
    // Normalize effort tier aliases.
    s = s
      .replace(/(^|-)extra-high($|-)/g, '$1xhigh$2')
      .replace(/(^|-)x-high($|-)/g, '$1xhigh$2')
      .replace(/(^|-)med($|-)/g, '$1medium$2');
    return s.replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  }

  function extractEffort(norm, allowedTiers, defaultTier = 'medium') {
    const tokens = norm.split('-');
    let tier = defaultTier;
    for (let i = tokens.length - 1; i >= 0; i--) {
      const t = tokens[i];
      if (t === 'xhigh' || t === 'high' || t === 'medium' || t === 'low') {
        tier = t;
        break;
      }
    }
    if (allowedTiers.includes(tier)) return tier;
    if (tier === 'xhigh' && allowedTiers.includes('high')) return 'high';
    return allowedTiers.includes('medium') ? 'medium' : allowedTiers[0];
  }

  function resolveBaseModelIcon(modelId, opts) {
    const isCoordinator =
      Boolean(opts.isCoordinator) ||
      String(opts.role || '').trim().toLowerCase() === 'coordinator';

    const norm = normalizeModelId(modelId);

    if (!norm) {
      return isCoordinator ? 'gemini-pro-orchestrator.png' : null;
    }

    if (EXACT_BY_ID.has(norm)) {
      return EXACT_BY_ID.get(norm);
    }

    if (isCoordinator && (norm === 'auto' || norm === 'default')) {
      return 'gemini-pro-orchestrator.png';
    }

    // Orchestrator variants (e.g. "gemini-pro-orchestrator-neon-high" or "pro-orchestrator-argon").
    if (norm.includes('orchestrator')) {
      if (norm.includes('argon')) return 'gemini-pro-orchestrator-argon.png';
      if (norm.includes('neon')) return 'gemini-pro-orchestrator-neon.png';
      return 'gemini-pro-orchestrator.png';
    }

    // Family fallbacks when exact version/tier differs slightly.
    if (norm.includes('claude') && norm.includes('opus')) {
      const tier = extractEffort(norm, ['low', 'medium', 'high']);
      return `claude-opus-5-5-${tier}.png`;
    }
    if (norm.includes('claude') && norm.includes('sonnet')) {
      const tier = extractEffort(norm, ['low', 'medium', 'high']);
      return `claude-sonnet-5-5-${tier}.png`;
    }
    if (norm.includes('gemini') && norm.includes('carbon')) {
      const tier = extractEffort(norm, ['low', 'medium', 'high']);
      return `gemini-4-carbon-${tier}.png`;
    }
    if (norm.includes('gemini') && norm.includes('hydrogen')) {
      const tier = extractEffort(norm, ['low', 'medium', 'high', 'xhigh']);
      return `gemini-4-hydrogen-${tier}.png`;
    }
    if (norm.includes('gemini') && norm.includes('krypton')) {
      const tier = extractEffort(norm, ['low', 'medium', 'high', 'xhigh']);
      return `gemini-4-krypton-${tier}.png`;
    }
    if (norm.includes('gemini') && norm.includes('neon-r')) {
      const tier = extractEffort(norm, ['low', 'medium', 'high', 'xhigh'], 'xhigh');
      if (tier === 'xhigh') return 'gemini-4-neon-r-xhigh.png';
      return `gemini-4-neon-${tier}.png`;
    }
    if (norm.includes('gemini') && norm.includes('neon')) {
      const tier = extractEffort(norm, ['low', 'medium', 'high', 'xhigh']);
      return `gemini-4-neon-${tier}.png`;
    }
    if (norm.includes('gemini') && norm.includes('helium')) {
      const tier = extractEffort(norm, ['low', 'medium', 'high', 'xhigh']);
      return `gemini-helium-${tier}.png`;
    }

    return null;
  }

  let userConfig = { enabled: true, coordinatorIcon: 'auto', models: {} };
  let userModels = new Map();

  function setUserConfig(cfg) {
    const enabled = typeof cfg?.enabled === 'boolean' ? cfg.enabled : true;
    const coord =
      typeof cfg?.coordinatorIcon === 'string' && cfg.coordinatorIcon.trim()
        ? cfg.coordinatorIcon.trim().toLowerCase()
        : 'auto';
    const nextModels = {};
    const nextMap = new Map();
    if (cfg && cfg.models && typeof cfg.models === 'object') {
      for (const [k, v] of Object.entries(cfg.models)) {
        const id = normalizeModelId(k);
        if (!id || !v || typeof v !== 'object') continue;
        const entry = {};
        if (typeof v.awake === 'string' && v.awake) entry.awake = v.awake;
        if (typeof v.sleep === 'string' && v.sleep) entry.sleep = v.sleep;
        if (entry.awake || entry.sleep) {
          nextModels[id] = entry;
          nextMap.set(id, entry);
        }
      }
    }
    userConfig = { enabled, coordinatorIcon: coord, models: nextModels };
    userModels = nextMap;
    return userConfig;
  }

  function getUserConfig() {
    return {
      enabled: userConfig.enabled,
      coordinatorIcon: userConfig.coordinatorIcon,
      models: { ...userConfig.models },
    };
  }

  function toAssetUrl(iconRef) {
    if (!iconRef || typeof iconRef !== 'string') return null;
    if (iconRef.startsWith('custom/')) {
      return '/swarm-icons/custom?file=' + encodeURIComponent(iconRef.slice(7));
    }
    return '/swarm-icons/assets/' + encodeURIComponent(iconRef);
  }

  function resolveModelIcon(modelId, options) {
    if (!userConfig.enabled) return null;
    const opts = options && typeof options === 'object' ? options : {};
    const isCoordinator =
      Boolean(opts.isCoordinator) ||
      String(opts.role || '').trim().toLowerCase() === 'coordinator';
    const effectiveModelId =
      isCoordinator && userConfig.coordinatorIcon && userConfig.coordinatorIcon !== 'auto'
        ? userConfig.coordinatorIcon
        : modelId;
    const norm = normalizeModelId(effectiveModelId);
    const sleeping = isSleepingState(opts);
    const base = resolveBaseModelIcon(effectiveModelId, opts);
    const baseId = base ? base.slice(0, -4) : '';
    const customEntry =
      (norm && userModels.get(norm)) ||
      (baseId && userModels.get(baseId)) ||
      null;

    if (customEntry) {
      if (sleeping) {
        if (customEntry.sleep) return 'custom/' + customEntry.sleep;
        if (base) return toSleepIcon(base);
        if (customEntry.awake) return 'custom/' + customEntry.awake;
      } else {
        if (customEntry.awake) return 'custom/' + customEntry.awake;
        if (base) return base;
        if (customEntry.sleep) return 'custom/' + customEntry.sleep;
      }
    }

    if (!base) return null;
    return sleeping ? toSleepIcon(base) : base;
  }

  const api = {
    ICON_FILES,
    SLEEP_ICON_FILES,
    normalizeModelId,
    isSleepingState,
    toSleepIcon,
    toAssetUrl,
    setUserConfig,
    getUserConfig,
    resolveModelIcon,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.SwarmIconResolver = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
