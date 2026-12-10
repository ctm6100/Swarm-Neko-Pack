(function () {
  'use strict';

  const resolver = window.SwarmIconResolver;
  if (!resolver) return;

  const memberMap = new Map();
  let leadKey = 'coordinator';

  function keyOf(name) {
    return String(name || '').trim().toLowerCase();
  }

  const COORDINATOR_COLOR = '#f5c542';
  const AGENT_PALETTE = [
    '#38bdf8', // sky
    '#f472b6', // pink
    '#34d399', // emerald
    '#fb923c', // orange
    '#a78bfa', // violet
    '#f87171', // coral
    '#2dd4bf', // teal
    '#facc15', // yellow
    '#818cf8', // indigo
    '#4ade80', // green
    '#e879f9', // fuchsia
    '#60a5fa', // blue
    '#fb7185', // rose
    '#a3e635', // lime
    '#22d3ee', // cyan
    '#c084fc', // purple
  ];

  function colorForAgent(name) {
    const k = keyOf(name);
    if (!k) return '';
    if (k === 'coordinator' || (leadKey && k === leadKey)) {
      return COORDINATOR_COLOR;
    }
    const workers = [];
    for (const [mk, info] of memberMap.entries()) {
      if (mk === 'coordinator' || (leadKey && mk === leadKey)) continue;
      if (info && info.role === 'coordinator') continue;
      workers.push(mk);
    }
    workers.sort();
    const idx = workers.indexOf(k);
    if (idx !== -1) {
      return AGENT_PALETTE[idx % AGENT_PALETTE.length];
    }
    let h = 7;
    for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
    return AGENT_PALETTE[h % AGENT_PALETTE.length];
  }

  function escAttr(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[c]));
  }

  function recordMember(name, info) {
    const k = keyOf(name);
    if (!k || !info || typeof info !== 'object') return;
    const role = String(info.role || '').trim().toLowerCase();
    const model = String(info.model || info.applied_model || info.desired_model || '').trim();
    const sleeping = resolver.isSleepingState(info);
    const entry = { model, role, sleeping };
    memberMap.set(k, entry);
    if (role === 'coordinator') {
      leadKey = k;
      memberMap.set('coordinator', entry);
    }
  }

  function ingestSnapshot(snap) {
    if (!snap || typeof snap !== 'object') return;
    const list = snap.members;
    if (Array.isArray(list)) {
      for (const m of list) {
        if (!m || typeof m !== 'object') continue;
        recordMember(m.name || m.rawName, m);
      }
    } else if (list && typeof list === 'object') {
      for (const [k, m] of Object.entries(list)) {
        if (!m || typeof m !== 'object') continue;
        recordMember(m.rawName || k, m);
      }
    }
    if (window.SwarmHive && window.SwarmHive.leadName) {
      const lk = keyOf(window.SwarmHive.leadName);
      if (lk) leadKey = lk;
    }
  }

  const HOST_SELECTOR = '.o2-tile, .o2-mav, .o2-wchip, .o2-sb, .hv-bee, .o2-onb-i, .msg-av';
  const DOM_SLEEP_CLASS_RE = /(?:^|\s)(?:sleep|sleeping|asleep|idle|parked|landed|retired|done|is-idle|is-sleeping|st-idle|st-sleep|zzz)(?:\s|$)/i;
  const DOM_ACTIVE_CLASS_RE = /(?:^|\s)(?:working|running|busy|active|thinking|needs_you|waiting_on|needs|is-working|is-active|st-work|st-working|st-busy)(?:\s|$)/i;

  function detectDomSleeping(el) {
    if (!el) return null;
    const nodes = [el];
    const host = el.closest && el.closest(HOST_SELECTOR);
    if (host && host !== el) nodes.push(host);
    const wrap = el.querySelector && el.querySelector('.beewrap');
    if (wrap && wrap !== el) nodes.push(wrap);

    for (const node of nodes) {
      if (!node || !node.getAttribute) continue;
      const ds = node.dataset || {};
      if (ds.sleeping === 'true' || ds.idle === 'true') return true;
      if (ds.sleeping === 'false' || ds.idle === 'false') return false;
      const stateAttr = ds.state || ds.status || ds.mood || ds.activity || '';
      if (stateAttr) {
        return resolver.isSleepingState(stateAttr);
      }
      const cls = typeof node.className === 'string' ? node.className : '';
      if (DOM_ACTIVE_CLASS_RE.test(cls)) return false;
      if (DOM_SLEEP_CLASS_RE.test(cls)) return true;
    }
    if (el.querySelector && el.querySelector('.zzz, .sleep-z, [data-zzz]')) {
      return true;
    }
    return null;
  }

  const ONBOARD_PLACEHOLDER_MODELS = {
    'worker-a': 'claude-opus-5-5-medium',
    'worker-b': 'gemini-4-neon-medium',
    'worker-c': 'gemini-4-hydrogen-medium',
  };

  function resolveAgentIconUrl(agentName, overrideSleeping, allowPlaceholder) {
    const k = keyOf(agentName);
    if (!k) return null;
    const isCoord = k === 'coordinator' || (leadKey && k === leadKey);
    const info = memberMap.get(k) || (isCoord ? memberMap.get('coordinator') : null);
    const placeholderModel =
      !info && allowPlaceholder && ONBOARD_PLACEHOLDER_MODELS[k]
        ? ONBOARD_PLACEHOLDER_MODELS[k]
        : '';
    const sleeping =
      typeof overrideSleeping === 'boolean'
        ? overrideSleeping
        : Boolean(info && info.sleeping);
    const file = resolver.resolveModelIcon((info && info.model) || placeholderModel, {
      isCoordinator: isCoord || (info && info.role === 'coordinator'),
      role: info ? info.role : '',
      sleeping,
    });
    return file ? resolver.toAssetUrl(file) : null;
  }

  function applyBoxIcon(box) {
    const wrap = box.querySelector('.beewrap[data-bee]');
    if (!wrap) return;
    const domSleeping = detectDomSleeping(box);
    const inOnboard = Boolean(box.closest && box.closest('.o2-onb'));
    const url = resolveAgentIconUrl(wrap.dataset.bee, domSleeping, inOnboard);
    const host = box.closest(HOST_SELECTOR);

    if (!url) {
      box.classList.remove('swarm-custom-box');
      box.style.removeProperty('--swarm-agent-color');
      if (host) {
        host.classList.remove('swarm-custom-host');
        host.style.removeProperty('--swarm-agent-color');
      }
      const oldImg = box.querySelector(':scope > img.swarm-custom-icon');
      if (oldImg) oldImg.remove();
      return;
    }

    const agentColor = colorForAgent(wrap.dataset.bee);
    box.classList.add('swarm-custom-box');
    if (agentColor) box.style.setProperty('--swarm-agent-color', agentColor);
    if (host) {
      host.classList.add('swarm-custom-host');
      if (agentColor) host.style.setProperty('--swarm-agent-color', agentColor);
    }

    let img = box.querySelector(':scope > img.swarm-custom-icon');
    if (!img) {
      img = document.createElement('img');
      img.className = 'swarm-custom-icon';
      img.alt = '';
      img.draggable = false;
      box.appendChild(img);
    }
    if (img.getAttribute('src') !== url) {
      img.setAttribute('src', url);
    }
  }

  function applyHiveRows(root) {
    root.querySelectorAll('.hv-row[data-n]').forEach((row) => {
      const domSleeping = detectDomSleeping(row);
      const url = resolveAgentIconUrl(row.dataset.n, domSleeping);
      const img = row.querySelector('img');
      if (!img) return;
      if (url) {
        if (!img.dataset.swarmOrigSrc) {
          img.dataset.swarmOrigSrc = img.getAttribute('src') || '';
        }
        img.classList.add('swarm-custom-icon');
        const agentColor = colorForAgent(row.dataset.n);
        if (agentColor) img.style.setProperty('--swarm-agent-color', agentColor);
        if (img.getAttribute('src') !== url) {
          img.setAttribute('src', url);
        }
      } else if (img.dataset.swarmOrigSrc) {
        img.classList.remove('swarm-custom-icon');
        img.style.removeProperty('--swarm-agent-color');
        img.setAttribute('src', img.dataset.swarmOrigSrc);
        delete img.dataset.swarmOrigSrc;
      }
    });
  }

  function applyFeedAvatars(root) {
    root.querySelectorAll('.msg-av[data-swarm-agent]').forEach((av) => {
      const agent = av.dataset.swarmAgent;
      if (!agent) return;
      const url = resolveAgentIconUrl(agent);
      const img = av.querySelector('img');
      if (!img) return;
      if (url) {
        av.classList.add('swarm-custom-host');
        const agentColor = colorForAgent(agent);
        if (agentColor) av.style.setProperty('--swarm-agent-color', agentColor);
        img.classList.add('swarm-custom-icon');
        if (img.getAttribute('src') !== url) {
          img.setAttribute('src', url);
        }
      } else {
        av.classList.remove('swarm-custom-host');
        av.style.removeProperty('--swarm-agent-color');
        img.classList.remove('swarm-custom-icon');
        if (av.dataset.swarmOrigBee) {
          img.setAttribute('src', av.dataset.swarmOrigBee);
        }
      }
    });
  }

  function applyOnboardingSteps(root) {
    root.querySelectorAll('.o2-onb').forEach((onb) => {
      const stageWorkers = [...onb.querySelectorAll('.o2-onb-stage .o2-onb-w .beewrap[data-bee]')].map(
        (w) => w.dataset.bee
      );
      const targets = ['coordinator', stageWorkers[0] || 'worker-a', stageWorkers[1] || 'worker-b'];
      onb.querySelectorAll('.o2-onb-steps > li .o2-onb-i').forEach((tile, idx) => {
        const img = tile.querySelector('img');
        if (!img) return;
        const agentName = targets[idx] || 'worker-a';
        const url = resolveAgentIconUrl(agentName, false, true);
        if (url) {
          if (!img.dataset.swarmOrigSrc) {
            img.dataset.swarmOrigSrc = img.getAttribute('src') || '';
          }
          tile.classList.add('swarm-custom-host');
          const agentColor = colorForAgent(agentName);
          if (agentColor) tile.style.setProperty('--swarm-agent-color', agentColor);
          img.classList.add('swarm-custom-icon');
          if (img.getAttribute('src') !== url) {
            img.setAttribute('src', url);
          }
        } else {
          tile.classList.remove('swarm-custom-host');
          tile.style.removeProperty('--swarm-agent-color');
          img.classList.remove('swarm-custom-icon');
          if (img.dataset.swarmOrigSrc) {
            img.setAttribute('src', img.dataset.swarmOrigSrc);
            delete img.dataset.swarmOrigSrc;
          }
        }
      });
    });
  }

  function applyIcons(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('.beebox').forEach(applyBoxIcon);
    applyHiveRows(root);
    applyFeedAvatars(root);
    applyOnboardingSteps(root);
  }

  // Wrap fetch so /api/swarm snapshots update memberMap before app.js renders.
  const origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = function (input, init) {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      const promise = origFetch.apply(this, arguments);
      if (!url.includes('/api/swarm')) return promise;
      return promise.then((res) => {
        if (!res || typeof res.json !== 'function') return res;
        const origJson = res.json.bind(res);
        res.json = function () {
          return origJson().then((data) => {
            try {
              ingestSnapshot(data);
              scheduleSweep();
            } catch (e) {
              console.warn('[swarm-icons] snapshot ingest error:', e);
            }
            return data;
          });
        };
        return res;
      });
    };
  }

  // Wrap SwarmHive methods exposed by hive.js.
  const hive = window.SwarmHive;
  if (hive) {
    if (typeof hive.update === 'function') {
      const origUpdate = hive.update.bind(hive);
      hive.update = function (snapshot, element, opts) {
        ingestSnapshot(snapshot);
        const res = origUpdate(snapshot, element, opts);
        applyIcons(element || document);
        return res;
      };
    }

    if (typeof hive.map === 'function') {
      const origMap = hive.map.bind(hive);
      hive.map = function (snapshot, element, opts) {
        ingestSnapshot(snapshot);
        const res = origMap(snapshot, element, opts);
        applyIcons(element || document);
        return res;
      };
    }

    if (typeof hive.avatarHtml === 'function') {
      const origAvatarHtml = hive.avatarHtml.bind(hive);
      const origBeeSrcForFallback = typeof hive.beeSrc === 'function' ? hive.beeSrc.bind(hive) : null;
      hive.avatarHtml = function (name) {
        const url = resolveAgentIconUrl(name);
        const origBee = origBeeSrcForFallback ? origBeeSrcForFallback(name) : '';
        if (url) {
          const agentColor = colorForAgent(name);
          const colorStyle = agentColor ? ` style="--swarm-agent-color:${escAttr(agentColor)}"` : '';
          return `<span class="msg-av bee swarm-custom-host"${colorStyle} data-swarm-agent="${escAttr(name)}" data-swarm-orig-bee="${escAttr(origBee)}" aria-hidden="true"><img class="swarm-custom-icon" src="${escAttr(url)}" alt="" width="32" height="32" draggable="false"></span>`;
        }
        const raw = origAvatarHtml(name);
        return raw.replace(
          /^<span\s+class="msg-av bee"/,
          `<span class="msg-av bee" data-swarm-agent="${escAttr(name)}" data-swarm-orig-bee="${escAttr(origBee)}"`
        );
      };
    }

    if (typeof hive.beeSrc === 'function') {
      const origBeeSrc = hive.beeSrc.bind(hive);
      hive.beeSrc = function (name, stateOrOpts) {
        const explicitSleep =
          stateOrOpts !== undefined ? resolver.isSleepingState(stateOrOpts) : undefined;
        return resolveAgentIconUrl(name, explicitSleep) || origBeeSrc(name, stateOrOpts);
      };
    }
  }

  // Observe dynamic drawer / SVG / feed / status-class updates so awake & sleep icons stay synced.
  let pending = false;
  function scheduleSweep() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      applyIcons(document);
    });
  }

  if (typeof MutationObserver === 'function') {
    const startObserver = () => {
      const target = document.getElementById('board') || document.body;
      if (!target) return;
      const obs = new MutationObserver((mutations) => {
        for (const m of mutations) {
          if (
            (m.addedNodes && m.addedNodes.length > 0) ||
            m.type === 'attributes'
          ) {
            scheduleSweep();
            break;
          }
        }
      });
      obs.observe(target, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'data-state', 'data-status', 'data-sleeping', 'data-idle', 'data-bee'],
      });
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startObserver, { once: true });
    } else {
      startObserver();
    }
  }

  function applyConfig(cfg) {
    const normalized = resolver.setUserConfig(cfg);
    applyIcons(document);
    window.dispatchEvent(new CustomEvent('swarm-icons-config-changed', { detail: normalized }));
    return normalized;
  }

  function loadConfig() {
    if (typeof origFetch !== 'function') return Promise.resolve(resolver.getUserConfig());
    return origFetch('/swarm-icons/config', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((cfg) => (cfg ? applyConfig(cfg) : resolver.getUserConfig()))
      .catch(() => resolver.getUserConfig());
  }

  window.SwarmIconsController = {
    applyConfig,
    loadConfig,
    getConfig: () => resolver.getUserConfig(),
    refreshAll: () => applyIcons(document),
  };

  loadConfig();
})();
