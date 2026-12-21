<p align="center">
  <img src="assets/icons/gemini-pro-orchestrator.png" alt="Swarm Neko Pack" width="88" height="88" />
</p>

<h1 align="center">Swarm Neko Pack</h1>

<p align="center">
  A non-destructive pixel-art texture pack plugin for Antigravity's Swarm UI.<br />
  Replaces the default bee avatars with model-specific <strong>awake</strong> and <strong>sleeping (<code>zZ</code>)</strong> neko icons while keeping 100% of the default Swarm UI and features.
</p>

## Preview

### In Action (Live Awake/Sleep Swapping, Outlines & Config Menu)

<p align="center">
  <img src="assets/screenshots/demo.gif" alt="Swarm Neko Pack in action — live awake/sleeping icon swaps, per-agent outlines, and Icons config menu" width="460" />
</p>

<p align="center">
  <a href="assets/screenshots/graph-demo.mp4">Watch the Graph tab demo video (MP4)</a>
</p>

| Overview Tab | Members Tab |
| :---: | :---: |
| <img src="assets/screenshots/overview.png" alt="Swarm Overview with Neko Pack icons" width="380" /> | <img src="assets/screenshots/members.png" alt="Swarm Members with awake and sleeping Neko Pack icons" width="380" /> |

### Icons Config Menu

Click **`Icons`** in the top-right Swarm header bar (next to `● Live`) to open the built-in config menu — toggle custom icons **Enabled / Disabled** live, click any model's **Awake** or **Sleep** thumbnail to upload your own image, add new model IDs with custom icons, or **Reset to Default** anytime (all settings and uploaded images persist across restarts).

<p align="center">
  <img src="assets/screenshots/config-menu.png" alt="Swarm Neko Pack Icons Config Menu" width="460" />
</p>

## Features

- **Pure Texture Pack**: Dynamically wraps Antigravity's built-in `swarm_board` sidecar in memory — **Overview**, **Board**, **Members**, **Graph**, search, filters, channels, and future Antigravity updates stay completely default.
- **Live Awake & Sleeping (`zZ`) Swapping**: Automatically displays `<model-id>.png` while an agent is active (`working`, `needs_you`, `waiting_on`) and switches to `<model-id>-sleep.png` when idle/parked (`parked`, `waiting`, `landed`, `retired`, `killed`).
- **Crisp Pixel Art**: Renders with `image-rendering: pixelated` inside Swarm's existing rounded-square avatar containers without clipping status dots.
- **Graceful Fallbacks**: Strips provider prefixes (`google/`, `anthropic/`, `models/`), matches case-insensitively, falls back to the closest family tier when needed, defaults an unspecified Coordinator to `gemini-pro-orchestrator`, and keeps Swarm's default bee icon for unmapped models.
- **Built-in Icons Config Menu**: Click **Icons** in the Swarm header bar to toggle custom icons **Enabled / Disabled** live (instant revert to default bees), replace any built-in model's awake or sleeping (`zZ`) icon with your own image, or add brand-new model IDs with custom icons.
- **Non-Destructive & Reversible**: Never modifies built-in Antigravity files; uninstalling restores the default bees immediately.

## Icon Gallery (29 Awake + 29 Sleeping)

### Coordinator (Orchestrators)

| Model ID | Awake | Sleeping (`zZ`) |
| :--- | :---: | :---: |
| `gemini-pro-orchestrator` | <img src="assets/icons/gemini-pro-orchestrator.png" width="48" height="48" alt="gemini-pro-orchestrator" /> | <img src="assets/icons/gemini-pro-orchestrator-sleep.png" width="48" height="48" alt="gemini-pro-orchestrator-sleep" /> |
| `gemini-pro-orchestrator-argon` | <img src="assets/icons/gemini-pro-orchestrator-argon.png" width="48" height="48" alt="gemini-pro-orchestrator-argon" /> | <img src="assets/icons/gemini-pro-orchestrator-argon-sleep.png" width="48" height="48" alt="gemini-pro-orchestrator-argon-sleep" /> |
| `gemini-pro-orchestrator-neon` | <img src="assets/icons/gemini-pro-orchestrator-neon.png" width="48" height="48" alt="gemini-pro-orchestrator-neon" /> | <img src="assets/icons/gemini-pro-orchestrator-neon-sleep.png" width="48" height="48" alt="gemini-pro-orchestrator-neon-sleep" /> |

### Workers

| Model ID | Awake | Sleeping (`zZ`) |
| :--- | :---: | :---: |
| `claude-opus-5-5-low` | <img src="assets/icons/claude-opus-5-5-low.png" width="48" height="48" alt="claude-opus-5-5-low" /> | <img src="assets/icons/claude-opus-5-5-low-sleep.png" width="48" height="48" alt="claude-opus-5-5-low-sleep" /> |
| `claude-opus-5-5-medium` | <img src="assets/icons/claude-opus-5-5-medium.png" width="48" height="48" alt="claude-opus-5-5-medium" /> | <img src="assets/icons/claude-opus-5-5-medium-sleep.png" width="48" height="48" alt="claude-opus-5-5-medium-sleep" /> |
| `claude-opus-5-5-high` | <img src="assets/icons/claude-opus-5-5-high.png" width="48" height="48" alt="claude-opus-5-5-high" /> | <img src="assets/icons/claude-opus-5-5-high-sleep.png" width="48" height="48" alt="claude-opus-5-5-high-sleep" /> |
| `claude-sonnet-5-5-low` | <img src="assets/icons/claude-sonnet-5-5-low.png" width="48" height="48" alt="claude-sonnet-5-5-low" /> | <img src="assets/icons/claude-sonnet-5-5-low-sleep.png" width="48" height="48" alt="claude-sonnet-5-5-low-sleep" /> |
| `claude-sonnet-5-5-medium` | <img src="assets/icons/claude-sonnet-5-5-medium.png" width="48" height="48" alt="claude-sonnet-5-5-medium" /> | <img src="assets/icons/claude-sonnet-5-5-medium-sleep.png" width="48" height="48" alt="claude-sonnet-5-5-medium-sleep" /> |
| `claude-sonnet-5-5-high` | <img src="assets/icons/claude-sonnet-5-5-high.png" width="48" height="48" alt="claude-sonnet-5-5-high" /> | <img src="assets/icons/claude-sonnet-5-5-high-sleep.png" width="48" height="48" alt="claude-sonnet-5-5-high-sleep" /> |
| `gemini-4-carbon-low` | <img src="assets/icons/gemini-4-carbon-low.png" width="48" height="48" alt="gemini-4-carbon-low" /> | <img src="assets/icons/gemini-4-carbon-low-sleep.png" width="48" height="48" alt="gemini-4-carbon-low-sleep" /> |
| `gemini-4-carbon-medium` | <img src="assets/icons/gemini-4-carbon-medium.png" width="48" height="48" alt="gemini-4-carbon-medium" /> | <img src="assets/icons/gemini-4-carbon-medium-sleep.png" width="48" height="48" alt="gemini-4-carbon-medium-sleep" /> |
| `gemini-4-carbon-high` | <img src="assets/icons/gemini-4-carbon-high.png" width="48" height="48" alt="gemini-4-carbon-high" /> | <img src="assets/icons/gemini-4-carbon-high-sleep.png" width="48" height="48" alt="gemini-4-carbon-high-sleep" /> |
| `gemini-4-hydrogen-low` | <img src="assets/icons/gemini-4-hydrogen-low.png" width="48" height="48" alt="gemini-4-hydrogen-low" /> | <img src="assets/icons/gemini-4-hydrogen-low-sleep.png" width="48" height="48" alt="gemini-4-hydrogen-low-sleep" /> |
| `gemini-4-hydrogen-medium` | <img src="assets/icons/gemini-4-hydrogen-medium.png" width="48" height="48" alt="gemini-4-hydrogen-medium" /> | <img src="assets/icons/gemini-4-hydrogen-medium-sleep.png" width="48" height="48" alt="gemini-4-hydrogen-medium-sleep" /> |
| `gemini-4-hydrogen-high` | <img src="assets/icons/gemini-4-hydrogen-high.png" width="48" height="48" alt="gemini-4-hydrogen-high" /> | <img src="assets/icons/gemini-4-hydrogen-high-sleep.png" width="48" height="48" alt="gemini-4-hydrogen-high-sleep" /> |
| `gemini-4-hydrogen-xhigh` | <img src="assets/icons/gemini-4-hydrogen-xhigh.png" width="48" height="48" alt="gemini-4-hydrogen-xhigh" /> | <img src="assets/icons/gemini-4-hydrogen-xhigh-sleep.png" width="48" height="48" alt="gemini-4-hydrogen-xhigh-sleep" /> |
| `gemini-4-krypton-low` | <img src="assets/icons/gemini-4-krypton-low.png" width="48" height="48" alt="gemini-4-krypton-low" /> | <img src="assets/icons/gemini-4-krypton-low-sleep.png" width="48" height="48" alt="gemini-4-krypton-low-sleep" /> |
| `gemini-4-krypton-medium` | <img src="assets/icons/gemini-4-krypton-medium.png" width="48" height="48" alt="gemini-4-krypton-medium" /> | <img src="assets/icons/gemini-4-krypton-medium-sleep.png" width="48" height="48" alt="gemini-4-krypton-medium-sleep" /> |
| `gemini-4-krypton-high` | <img src="assets/icons/gemini-4-krypton-high.png" width="48" height="48" alt="gemini-4-krypton-high" /> | <img src="assets/icons/gemini-4-krypton-high-sleep.png" width="48" height="48" alt="gemini-4-krypton-high-sleep" /> |
| `gemini-4-krypton-xhigh` | <img src="assets/icons/gemini-4-krypton-xhigh.png" width="48" height="48" alt="gemini-4-krypton-xhigh" /> | <img src="assets/icons/gemini-4-krypton-xhigh-sleep.png" width="48" height="48" alt="gemini-4-krypton-xhigh-sleep" /> |
| `gemini-4-neon-low` | <img src="assets/icons/gemini-4-neon-low.png" width="48" height="48" alt="gemini-4-neon-low" /> | <img src="assets/icons/gemini-4-neon-low-sleep.png" width="48" height="48" alt="gemini-4-neon-low-sleep" /> |
| `gemini-4-neon-medium` | <img src="assets/icons/gemini-4-neon-medium.png" width="48" height="48" alt="gemini-4-neon-medium" /> | <img src="assets/icons/gemini-4-neon-medium-sleep.png" width="48" height="48" alt="gemini-4-neon-medium-sleep" /> |
| `gemini-4-neon-high` | <img src="assets/icons/gemini-4-neon-high.png" width="48" height="48" alt="gemini-4-neon-high" /> | <img src="assets/icons/gemini-4-neon-high-sleep.png" width="48" height="48" alt="gemini-4-neon-high-sleep" /> |
| `gemini-4-neon-xhigh` | <img src="assets/icons/gemini-4-neon-xhigh.png" width="48" height="48" alt="gemini-4-neon-xhigh" /> | <img src="assets/icons/gemini-4-neon-xhigh-sleep.png" width="48" height="48" alt="gemini-4-neon-xhigh-sleep" /> |
| `gemini-4-neon-r-xhigh` | <img src="assets/icons/gemini-4-neon-r-xhigh.png" width="48" height="48" alt="gemini-4-neon-r-xhigh" /> | <img src="assets/icons/gemini-4-neon-r-xhigh-sleep.png" width="48" height="48" alt="gemini-4-neon-r-xhigh-sleep" /> |
| `gemini-helium-low` | <img src="assets/icons/gemini-helium-low.png" width="48" height="48" alt="gemini-helium-low" /> | <img src="assets/icons/gemini-helium-low-sleep.png" width="48" height="48" alt="gemini-helium-low-sleep" /> |
| `gemini-helium-medium` | <img src="assets/icons/gemini-helium-medium.png" width="48" height="48" alt="gemini-helium-medium" /> | <img src="assets/icons/gemini-helium-medium-sleep.png" width="48" height="48" alt="gemini-helium-medium-sleep" /> |
| `gemini-helium-high` | <img src="assets/icons/gemini-helium-high.png" width="48" height="48" alt="gemini-helium-high" /> | <img src="assets/icons/gemini-helium-high-sleep.png" width="48" height="48" alt="gemini-helium-high-sleep" /> |
| `gemini-helium-xhigh` | <img src="assets/icons/gemini-helium-xhigh.png" width="48" height="48" alt="gemini-helium-xhigh" /> | <img src="assets/icons/gemini-helium-xhigh-sleep.png" width="48" height="48" alt="gemini-helium-xhigh-sleep" /> |

## Install & Enable

Because Antigravity loads user plugins in `~/.gemini/config/plugins/` ahead of built-in plugins, installing this repo as `~/.gemini/config/plugins/swarm` shadows the built-in Swarm plugin non-destructively so the default **Swarm** tab renders the custom icons directly.

```bash
git clone https://github.com/ctm6100/Swarm-Neko-Pack.git ~/.gemini/config/plugins/swarm
```

*(For local development, symlink your working copy instead: `ln -sfn /path/to/Swarm-Neko-Pack ~/.gemini/config/plugins/swarm`.)*

Then:
1. Open Antigravity's **Customizations → Plugins** panel and confirm **Swarm** is enabled.
2. Toggle **Swarm** off/on (or restart Antigravity) so the `swarm_board` sidecar reloads with the texture pack active.

## How It Hooks In

Antigravity does not expose a native cross-plugin icon hook for built-in sidecars. Instead:

1. `sidecars/swarm_board/main.mjs` patches `SidecarApp.prototype.page` and `SidecarApp.prototype.run` in memory, ensures `SWARM_OVERVIEW` and `SWARM_GRAPH_TAB` stay enabled, and dynamically imports Antigravity's untouched built-in `swarm_board/main.mjs`.
2. On `/`, it injects `/swarm-icons/icons.css`, `/swarm-icons/resolver.js`, `/swarm-icons/override.js`, and `/swarm-icons/config_ui.js` and registers `/swarm-icons/assets/<file>.png` for all 58 bundled PNGs.
3. In the browser, `override.js` intercepts `/api/swarm` snapshots and wraps `window.SwarmHive` to swap bee sprites in place with awake or sleeping pixel-art PNGs.

## Uninstall / Restore Default Bees

Remove the installed plugin directory (or symlink) and restart Antigravity (or toggle **Swarm** in **Customizations → Plugins**):

```bash
rm -rf ~/.gemini/config/plugins/swarm
```

## Verify

Run the verification suite (validates all 58 PNG assets, manifests, feature flags, model/sleep resolution, and HTML injection):

```bash
node test/verify.mjs
```
