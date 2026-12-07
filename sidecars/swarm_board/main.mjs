import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SidecarApp, Response } from 'sidecar_sdk';
import { findBuiltinSwarmBoard, injectSwarmIconsHtml } from './inject.mjs';
import {
  deleteModelIcons,
  loadConfig,
  readCustomAsset,
  resetConfig,
  resolveConfigDir,
  saveModelIcons,
  setCoordinatorIcon,
  setEnabled,
} from './config_store.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ICONS_DIR = resolve(__dirname, '../../assets/icons');
const CONFIG_DIR = resolveConfigDir();

const origPage = SidecarApp.prototype.page;
SidecarApp.prototype.page = function patchedPage(route, handler) {
  if (route === '/' && typeof handler === 'function') {
    return origPage.call(this, route, (...args) => injectSwarmIconsHtml(handler(...args)));
  }
  return origPage.call(this, route, handler);
};

const origRun = SidecarApp.prototype.run;
SidecarApp.prototype.run = function patchedRun(...args) {
  this.api(
    '/swarm-icons/icons.css',
    () => new Response(readFileSync(join(__dirname, 'icons.css'), 'utf-8'), { contentType: 'text/css' }),
    'GET'
  );
  this.api(
    '/swarm-icons/resolver.js',
    () =>
      new Response(readFileSync(join(__dirname, 'resolver.js'), 'utf-8'), {
        contentType: 'application/javascript',
      }),
    'GET'
  );
  this.api(
    '/swarm-icons/override.js',
    () =>
      new Response(readFileSync(join(__dirname, 'override.js'), 'utf-8'), {
        contentType: 'application/javascript',
      }),
    'GET'
  );
  this.api(
    '/swarm-icons/config_ui.js',
    () =>
      new Response(readFileSync(join(__dirname, 'config_ui.js'), 'utf-8'), {
        contentType: 'application/javascript',
      }),
    'GET'
  );

  // User config & custom uploaded icon routes
  this.api('/swarm-icons/config', () => loadConfig(CONFIG_DIR), 'GET');

  this.api(
    '/swarm-icons/config/toggle',
    (data) => {
      const enabled = data && typeof data.enabled === 'boolean' ? data.enabled : true;
      return setEnabled(CONFIG_DIR, enabled);
    },
    'POST'
  );

  this.api(
    '/swarm-icons/config/coordinator',
    (data) => {
      try {
        return setCoordinatorIcon(CONFIG_DIR, data?.coordinatorIcon || 'auto');
      } catch (err) {
        return new Response(
          JSON.stringify({ error: err?.message || 'Failed to update coordinator icon.' }),
          { status: 400, contentType: 'application/json' }
        );
      }
    },
    'POST'
  );

  this.api(
    '/swarm-icons/config/model',
    (data) => {
      try {
        return saveModelIcons(CONFIG_DIR, data || {});
      } catch (err) {
        return new Response(JSON.stringify({ error: err?.message || 'Failed to save icon.' }), {
          status: 400,
          contentType: 'application/json',
        });
      }
    },
    'POST'
  );

  this.api(
    '/swarm-icons/config/delete',
    (data) => {
      try {
        const modelId = data?.modelId || '';
        const slot = data?.slot || 'all';
        return deleteModelIcons(CONFIG_DIR, modelId, slot);
      } catch (err) {
        return new Response(JSON.stringify({ error: err?.message || 'Failed to delete icon.' }), {
          status: 400,
          contentType: 'application/json',
        });
      }
    },
    'POST'
  );

  this.api(
    '/swarm-icons/config/reset',
    () => {
      try {
        return resetConfig(CONFIG_DIR);
      } catch (err) {
        return new Response(JSON.stringify({ error: err?.message || 'Failed to reset settings.' }), {
          status: 400,
          contentType: 'application/json',
        });
      }
    },
    'POST'
  );

  this.api(
    '/swarm-icons/custom',
    (data) => {
      const asset = readCustomAsset(CONFIG_DIR, data?.file || '');
      if (!asset) {
        return new Response('not found', { status: 404 });
      }
      return new Response(asset.buffer, {
        contentType: asset.contentType,
        headers: {
          'Cache-Control': 'public, max-age=31536000, immutable',
          'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
          'X-Content-Type-Options': 'nosniff',
        },
      });
    },
    'GET'
  );

  for (const file of readdirSync(ICONS_DIR)) {
    if (!file.toLowerCase().endsWith('.png')) continue;
    const fullPath = join(ICONS_DIR, file);
    this.api(
      `/swarm-icons/assets/${file}`,
      () =>
        new Response(readFileSync(fullPath), {
          contentType: 'image/png',
          headers: { 'Cache-Control': 'public, max-age=86400' },
        }),
      'GET'
    );
  }

  return origRun.apply(this, args);
};

for (const [key, fallback] of [
  ['SWARM_OVERVIEW', 'true'],
  ['SWARM_GRAPH_TAB', 'true'],
]) {
  const val = process.env[key];
  if (!val || /^\$\{flag:[^}]+\}$/.test(val)) {
    process.env[key] = fallback;
  }
}

const builtinMainPath = findBuiltinSwarmBoard();
await import(pathToFileURL(builtinMainPath).href);
