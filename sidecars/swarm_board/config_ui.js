(function () {
  'use strict';

  const resolver = window.SwarmIconResolver;
  if (!resolver) return;

  const BUILTIN_IDS = resolver.ICON_FILES.map((f) => f.slice(0, -4));
  const BUILTIN_SET = new Set(BUILTIN_IDS);

  let modalEl = null;
  let triggerBtn = null;
  let searchQuery = '';
  let statusMsg = '';
  let statusIsError = false;
  let pendingAdd = { modelId: '', awakeDataUrl: '', sleepDataUrl: '' };
  let confirmReset = false;
  let confirmResetTimer = null;

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[c]));
  }

  function getConfig() {
    return window.SwarmIconsController
      ? window.SwarmIconsController.getConfig()
      : resolver.getUserConfig();
  }

  function applyConfig(cfg) {
    if (window.SwarmIconsController) {
      window.SwarmIconsController.applyConfig(cfg);
    } else {
      resolver.setUserConfig(cfg);
    }
    syncTriggerState();
    if (modalEl && !modalEl.classList.contains('hidden')) {
      renderModalBody();
    }
  }

  async function postJson(url, body) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error('No file selected.'));
      if (file.size > 8 * 1024 * 1024) return reject(new Error('Image exceeds 8 MiB limit.'));
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });
  }

  function setStatus(msg, isError) {
    statusMsg = msg || '';
    statusIsError = Boolean(isError);
    const bar = modalEl && modalEl.querySelector('.swarm-cfg-status');
    if (bar) {
      bar.textContent = statusMsg;
      bar.classList.toggle('error', statusIsError);
      bar.classList.toggle('hidden', !statusMsg);
    }
  }

  function syncTriggerState() {
    if (!triggerBtn) return;
    const cfg = getConfig();
    triggerBtn.classList.toggle('is-disabled', !cfg.enabled);
    triggerBtn.setAttribute(
      'title',
      cfg.enabled
        ? 'Swarm Neko Pack: Enabled (click to configure icons)'
        : 'Swarm Neko Pack: Disabled (click to configure icons)'
    );
  }

  function previewUrlFor(id, slot, cfg) {
    const entry = cfg.models && cfg.models[id];
    if (entry && entry[slot]) {
      return resolver.toAssetUrl('custom/' + entry[slot]);
    }
    if (BUILTIN_SET.has(id)) {
      return resolver.toAssetUrl(slot === 'sleep' ? `${id}-sleep.png` : `${id}.png`);
    }
    if (entry && entry.awake) {
      return resolver.toAssetUrl('custom/' + entry.awake);
    }
    return '';
  }

  function buildRowHtml(id, isCustom, cfg) {
    const entry = (cfg.models && cfg.models[id]) || {};
    const hasOverride = Boolean(entry.awake || entry.sleep);
    const awakeUrl = previewUrlFor(id, 'awake', cfg);
    const sleepUrl = previewUrlFor(id, 'sleep', cfg);
    const badge = isCustom
      ? '<span class="swarm-cfg-badge custom">Custom</span>'
      : hasOverride
        ? '<span class="swarm-cfg-badge edited">Edited</span>'
        : '';
    const actionBtn = isCustom
      ? `<button type="button" class="swarm-cfg-mini danger" data-action="delete" data-id="${esc(id)}" title="Delete custom model">Delete</button>`
      : hasOverride
        ? `<button type="button" class="swarm-cfg-mini" data-action="reset" data-id="${esc(id)}" title="Reset to default Neko Pack icon">Reset</button>`
        : '';

    return `
      <div class="swarm-cfg-row" data-model-id="${esc(id)}">
        <div class="swarm-cfg-thumbs">
          <button type="button" class="swarm-cfg-thumb" data-action="upload" data-id="${esc(id)}" data-slot="awake" title="Click to replace Awake icon">
            ${awakeUrl ? `<img src="${esc(awakeUrl)}" alt="" />` : '<span>+</span>'}
            <i>Awake</i>
          </button>
          <button type="button" class="swarm-cfg-thumb" data-action="upload" data-id="${esc(id)}" data-slot="sleep" title="Click to replace Sleeping (zZ) icon">
            ${sleepUrl ? `<img src="${esc(sleepUrl)}" alt="" />` : '<span>zZ</span>'}
            <i>Sleep</i>
          </button>
        </div>
        <div class="swarm-cfg-info">
          <div class="swarm-cfg-id">${esc(id)}${badge}</div>
          <div class="swarm-cfg-hint">Click Awake or Sleep icon to upload a custom image</div>
        </div>
        <div class="swarm-cfg-actions">${actionBtn}</div>
      </div>`;
  }

  function renderModalBody() {
    if (!modalEl) return;
    const cfg = getConfig();
    const toggleBtn = modalEl.querySelector('#swarm-cfg-toggle');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(cfg.enabled));
      toggleBtn.classList.toggle('on', cfg.enabled);
      toggleBtn.textContent = cfg.enabled ? 'Enabled' : 'Disabled';
    }
    const coordSel = modalEl.querySelector('#swarm-cfg-coord');
    if (coordSel) {
      coordSel.value = cfg.coordinatorIcon || 'auto';
    }

    const listEl = modalEl.querySelector('#swarm-cfg-list');
    if (!listEl) return;

    const q = searchQuery.trim().toLowerCase();
    const customIds = Object.keys(cfg.models || {})
      .filter((id) => !BUILTIN_SET.has(id))
      .sort();
    const filteredCustom = customIds.filter((id) => !q || id.includes(q));
    const filteredBuiltin = BUILTIN_IDS.filter((id) => !q || id.includes(q));

    let html = '';
    if (filteredCustom.length) {
      html += `<div class="swarm-cfg-sec">Custom Models (${filteredCustom.length})</div>`;
      html += filteredCustom.map((id) => buildRowHtml(id, true, cfg)).join('');
    }
    html += `<div class="swarm-cfg-sec">Built-in Models (${filteredBuiltin.length})</div>`;
    if (filteredBuiltin.length) {
      html += filteredBuiltin.map((id) => buildRowHtml(id, false, cfg)).join('');
    } else {
      html += `<div class="swarm-cfg-empty">No models match "${esc(searchQuery)}".</div>`;
    }

    listEl.innerHTML = html;
  }

  function clearResetConfirm() {
    confirmReset = false;
    if (confirmResetTimer) {
      clearTimeout(confirmResetTimer);
      confirmResetTimer = null;
    }
    const resetBtn = modalEl && modalEl.querySelector('#swarm-cfg-reset-all');
    if (resetBtn) {
      resetBtn.textContent = 'Reset to Default';
      resetBtn.classList.remove('confirming');
    }
  }

  function openModal() {
    ensureModal();
    clearResetConfirm();
    setStatus('', false);
    renderModalBody();
    modalEl.classList.remove('hidden');
  }

  function closeModal() {
    clearResetConfirm();
    if (modalEl) modalEl.classList.add('hidden');
  }

  function pickAndUpload(modelId, slot) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml';
    input.onchange = async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      try {
        setStatus(`Uploading ${slot} icon for ${modelId}…`, false);
        const dataUrl = await readFileAsDataUrl(file);
        const payload = { modelId };
        if (slot === 'sleep') payload.sleepDataUrl = dataUrl;
        else payload.awakeDataUrl = dataUrl;
        const updated = await postJson('/swarm-icons/config/model', payload);
        applyConfig(updated);
        setStatus(`Updated ${slot} icon for ${modelId}.`, false);
      } catch (err) {
        setStatus(err.message || 'Upload failed.', true);
      }
    };
    input.click();
  }

  function ensureModal() {
    if (modalEl) return;
    modalEl = document.createElement('div');
    modalEl.id = 'swarm-cfg-modal';
    modalEl.className = 'swarm-cfg-modal hidden';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-label', 'Swarm Neko Pack Settings');
    modalEl.innerHTML = `
      <div class="swarm-cfg-card">
        <header class="swarm-cfg-head">
          <div class="swarm-cfg-title-wrap">
            <img class="swarm-cfg-logo" src="/swarm-icons/assets/gemini-pro-orchestrator.png" alt="" width="24" height="24" />
            <div>
              <div class="swarm-cfg-title">Swarm Neko Pack</div>
              <div class="swarm-cfg-sub">Enable/disable icons, replace any model icon, or add new models</div>
            </div>
          </div>
          <div class="swarm-cfg-head-right">
            <button type="button" id="swarm-cfg-toggle" class="swarm-cfg-toggle on" aria-pressed="true">Enabled</button>
            <button type="button" id="swarm-cfg-close" class="icon-btn" aria-label="Close settings" title="Close">
              <svg class="icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>
            </button>
          </div>
        </header>

        <div class="swarm-cfg-status hidden" role="status"></div>

        <div class="swarm-cfg-coord-row">
          <label for="swarm-cfg-coord" class="swarm-cfg-coord-label">
            <span>Coordinator Icon</span>
            <small>Override when Swarm reports the Executor model</small>
          </label>
          <select id="swarm-cfg-coord" class="swarm-cfg-select" data-testid="swarm-icons-coordinator-select">
            <option value="auto">Auto (match Swarm model)</option>
            <option value="gemini-pro-orchestrator">Orchestrator (Carbon)</option>
            <option value="gemini-pro-orchestrator-argon">Orchestrator (Argon)</option>
            <option value="gemini-pro-orchestrator-neon">Orchestrator (Neon)</option>
          </select>
        </div>

        <form id="swarm-cfg-add-form" class="swarm-cfg-add">
          <div class="swarm-cfg-add-title">Add New Model</div>
          <div class="swarm-cfg-add-grid">
            <input id="swarm-cfg-new-id" type="text" placeholder="Model ID (e.g. gpt-5-high, deepseek-r1)" autocomplete="off" required />
            <label class="swarm-cfg-file-btn">
              <input id="swarm-cfg-new-awake" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" />
              <span id="swarm-cfg-new-awake-label">Awake icon *</span>
            </label>
            <label class="swarm-cfg-file-btn">
              <input id="swarm-cfg-new-sleep" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" />
              <span id="swarm-cfg-new-sleep-label">Sleep icon (optional)</span>
            </label>
            <button type="submit" class="swarm-cfg-submit">Add Model</button>
          </div>
        </form>

        <div class="swarm-cfg-search-wrap">
          <input id="swarm-cfg-search" type="search" placeholder="Filter models…" autocomplete="off" />
        </div>

        <div id="swarm-cfg-list" class="swarm-cfg-list"></div>

        <footer class="swarm-cfg-foot">
          <button type="button" id="swarm-cfg-reset-all" class="swarm-cfg-reset-all" data-testid="swarm-icons-reset-all">Reset to Default</button>
          <span class="swarm-cfg-foot-hint">Restores default Neko Pack icons &amp; removes custom models</span>
        </footer>
      </div>
    `;

    modalEl.addEventListener('click', async (e) => {
      if (e.target === modalEl) {
        closeModal();
        return;
      }
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.id === 'swarm-cfg-close') {
        closeModal();
        return;
      }
      if (btn.id === 'swarm-cfg-reset-all') {
        if (!confirmReset) {
          confirmReset = true;
          btn.textContent = 'Click again to confirm reset';
          btn.classList.add('confirming');
          confirmResetTimer = setTimeout(clearResetConfirm, 4000);
          return;
        }
        clearResetConfirm();
        try {
          const updated = await postJson('/swarm-icons/config/reset', {});
          applyConfig(updated);
          setStatus('Reset all settings and custom icons to default.', false);
        } catch (err) {
          setStatus(err.message || 'Failed to reset settings.', true);
        }
        return;
      }
      if (btn.id === 'swarm-cfg-toggle') {
        const nextEnabled = !getConfig().enabled;
        try {
          const updated = await postJson('/swarm-icons/config/toggle', { enabled: nextEnabled });
          applyConfig(updated);
          setStatus(nextEnabled ? 'Custom icons enabled.' : 'Custom icons disabled (using default bees).', false);
        } catch (err) {
          setStatus(err.message || 'Failed to update toggle.', true);
        }
        return;
      }
      const action = btn.dataset.action;
      const id = btn.dataset.id;
      if (!action || !id) return;
      if (action === 'upload') {
        pickAndUpload(id, btn.dataset.slot || 'awake');
      } else if (action === 'reset' || action === 'delete') {
        try {
          const updated = await postJson('/swarm-icons/config/delete', { modelId: id, slot: 'all' });
          applyConfig(updated);
          setStatus(action === 'delete' ? `Removed custom model ${id}.` : `Reset ${id} to default icon.`, false);
        } catch (err) {
          setStatus(err.message || 'Failed to update model.', true);
        }
      }
    });

    const awakeInput = modalEl.querySelector('#swarm-cfg-new-awake');
    const sleepInput = modalEl.querySelector('#swarm-cfg-new-sleep');
    const awakeLabel = modalEl.querySelector('#swarm-cfg-new-awake-label');
    const sleepLabel = modalEl.querySelector('#swarm-cfg-new-sleep-label');

    awakeInput.addEventListener('change', async () => {
      const f = awakeInput.files && awakeInput.files[0];
      if (!f) {
        pendingAdd.awakeDataUrl = '';
        awakeLabel.textContent = 'Awake icon *';
        return;
      }
      try {
        pendingAdd.awakeDataUrl = await readFileAsDataUrl(f);
        awakeLabel.textContent = f.name.slice(0, 18);
      } catch (err) {
        setStatus(err.message, true);
      }
    });

    sleepInput.addEventListener('change', async () => {
      const f = sleepInput.files && sleepInput.files[0];
      if (!f) {
        pendingAdd.sleepDataUrl = '';
        sleepLabel.textContent = 'Sleep icon (optional)';
        return;
      }
      try {
        pendingAdd.sleepDataUrl = await readFileAsDataUrl(f);
        sleepLabel.textContent = f.name.slice(0, 18);
      } catch (err) {
        setStatus(err.message, true);
      }
    });

    const form = modalEl.querySelector('#swarm-cfg-add-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const idInput = modalEl.querySelector('#swarm-cfg-new-id');
      const modelId = idInput.value.trim();
      if (!modelId) {
        setStatus('Enter a model ID first.', true);
        return;
      }
      if (!pendingAdd.awakeDataUrl) {
        setStatus('Choose an Awake icon image.', true);
        return;
      }
      try {
        setStatus(`Adding ${modelId}…`, false);
        const updated = await postJson('/swarm-icons/config/model', {
          modelId,
          awakeDataUrl: pendingAdd.awakeDataUrl,
          sleepDataUrl: pendingAdd.sleepDataUrl || undefined,
        });
        idInput.value = '';
        awakeInput.value = '';
        sleepInput.value = '';
        pendingAdd = { modelId: '', awakeDataUrl: '', sleepDataUrl: '' };
        awakeLabel.textContent = 'Awake icon *';
        sleepLabel.textContent = 'Sleep icon (optional)';
        applyConfig(updated);
        setStatus(`Saved custom icons for ${resolver.normalizeModelId(modelId)}.`, false);
      } catch (err) {
        setStatus(err.message || 'Failed to add model.', true);
      }
    });

    const coordSelect = modalEl.querySelector('#swarm-cfg-coord');
    coordSelect.addEventListener('change', async () => {
      try {
        const updated = await postJson('/swarm-icons/config/coordinator', {
          coordinatorIcon: coordSelect.value,
        });
        applyConfig(updated);
        const label = coordSelect.options[coordSelect.selectedIndex]?.text || coordSelect.value;
        setStatus(`Coordinator icon set to ${label}.`, false);
      } catch (err) {
        setStatus(err.message || 'Failed to update Coordinator icon.', true);
      }
    });

    const searchInput = modalEl.querySelector('#swarm-cfg-search');
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value;
      renderModalBody();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modalEl && !modalEl.classList.contains('hidden')) {
        closeModal();
      }
    });

    document.body.appendChild(modalEl);
  }

  function mountHeaderButton() {
    if (triggerBtn && document.body.contains(triggerBtn)) return;
    const headerRow = document.querySelector('.header-row');
    if (!headerRow) return;
    triggerBtn = document.createElement('button');
    triggerBtn.type = 'button';
    triggerBtn.id = 'swarm-cfg-btn';
    triggerBtn.className = 'swarm-cfg-btn';
    triggerBtn.setAttribute('data-testid', 'swarm-icons-config-btn');
    triggerBtn.innerHTML =
      '<img class="swarm-cfg-btn-ico" src="/swarm-icons/assets/gemini-pro-orchestrator.png" alt="" width="16" height="16" />' +
      '<span>Icons</span>';
    triggerBtn.addEventListener('click', openModal);
    const live = headerRow.querySelector('#live');
    if (live) {
      headerRow.insertBefore(triggerBtn, live);
    } else {
      headerRow.appendChild(triggerBtn);
    }
    syncTriggerState();
  }

  window.addEventListener('swarm-icons-config-changed', () => {
    syncTriggerState();
    if (modalEl && !modalEl.classList.contains('hidden')) {
      renderModalBody();
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountHeaderButton, { once: true });
  } else {
    mountHeaderButton();
  }
})();
