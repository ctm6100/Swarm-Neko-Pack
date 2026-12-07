import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SidecarApp, Response } from 'sidecar_sdk';
import { findBuiltinSwarmBoard, injectSwarmIconsHtml } from './inject.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ICONS_DIR = resolve(__dirname, '../../assets/icons');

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
