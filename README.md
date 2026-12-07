# Antigravity Swarm Custom Icons (`antigravity-swarm-icon`)

Replaces Swarm's default procedural pixel-art bee avatars on Coordinator and worker agent cards (Overview, Members, Board feed, and Graph) with model-specific pixel-art PNG icons bundled in `assets/icons/`.

## How It Hooks In

Antigravity's Swarm UI is served by a Node.js sidecar (`sidecars/swarm_board/main.mjs`) inside the built-in `swarm` plugin (`~/.gemini/antigravity/builtin/plugins/swarm/`), and Antigravity does not expose a native UI/icon override hook between plugins.

To keep everything **non-destructive, self-contained, and reversible**:

1. This plugin ships its own `swarm_board` sidecar (`sidecars/swarm_board/main.mjs`) that wraps `SidecarApp.prototype.page` and `SidecarApp.prototype.run` in memory before dynamically importing Antigravity's built-in `swarm_board/main.mjs`.
2. When serving `/`, it injects `/swarm-icons/icons.css`, `/swarm-icons/resolver.js`, and `/swarm-icons/override.js` into Swarm's HTML and registers `/swarm-icons/assets/<model>.png` routes for all 40 bundled PNGs (20 awake + 20 sleeping).
3. In the browser, `override.js` captures `/api/swarm` member snapshots, resolves each agent's `model` ID (stripping prefixes like `google/`, `anthropic/`, or `models/`, case-insensitively) to its matching PNG—automatically switching to `<model-id>-sleep.png` when an agent or Coordinator is idle/sleeping and back to `<model-id>.png` when active—and renders it with `image-rendering: pixelated` inside Swarm's rounded-square avatar containers. Unmapped worker models fall back to Swarm's default bee icon, and an unspecified Coordinator falls back to `gemini-pro-orchestrator.png` (or `gemini-pro-orchestrator-sleep.png` while idle).

No built-in Antigravity files are modified.

## Supported Model Icons (`assets/icons/`)

Each model ships with both an awake (`<model-id>.png`) and sleeping (`<model-id>-sleep.png`) pixel-art badge:

- **Coordinator**: `gemini-pro-orchestrator{,-sleep}.png`, `gemini-pro-orchestrator-argon{,-sleep}.png`, `gemini-pro-orchestrator-neon{,-sleep}.png`
- **Claude Opus 5.5**: `claude-opus-5-5-{low,medium,high}{,-sleep}.png`
- **Claude Sonnet 5.5**: `claude-sonnet-5-5-{low,medium,high}{,-sleep}.png`
- **Gemini 4 Carbon**: `gemini-4-carbon-{low,medium,high}{,-sleep}.png`
- **Gemini 4 Hydrogen**: `gemini-4-hydrogen-{low,medium,high,xhigh}{,-sleep}.png`
- **Gemini 4 Neon**: `gemini-4-neon-{low,medium,high,xhigh}{,-sleep}.png`

## Install & Enable

1. Symlink (or copy) this repository into Antigravity's global plugins folder:

   ```bash
   ln -s /Users/stevechong/git/antigravity-swarm-icon ~/.gemini/config/plugins/antigravity-swarm-icon
   ```

   *(Alternatively, register the repo's parent directory in `~/.gemini/config/plugins.json`.)*

2. Open Antigravity's **Plugins** panel (`Customizations → Plugins`), confirm **Swarm Custom Icons** is enabled, and open **Swarm (Custom Icons)** from the side pane's `+` menu.
3. *(Optional)* Toggle off the built-in **Swarm** plugin in **Plugins** if you only want **Swarm (Custom Icons)** shown in the side pane.

## Uninstall / Disable

- **Toggle off**: Disable **Swarm Custom Icons** in Antigravity's **Plugins** panel.
- **Uninstall**: Uninstall **Swarm Custom Icons** from the **Plugins** panel, or remove the symlink/directory:

  ```bash
  rm ~/.gemini/config/plugins/antigravity-swarm-icon
  ```

## Verify

Run the verification script (validates all 40 PNG assets (20 awake + 20 sleeping), manifests, model ID resolution, Coordinator/worker fallbacks, and HTML injection):

```bash
node test/verify.mjs
```
