<p align="center">
  <img src="assets/icon.png" alt="Send Options logo" width="128" height="128" />
</p>

# Send Options (`paseo-send-options`)

A [Paseo](https://paseo.sh) plugin that gives you both **customizable keybindings** and **visual composer controls** to choose between **Steer**, **Queue**, and **Interrupt** on every send — without changing your default Enter behavior.

## Features

- **Visual composer pills**: One-click **Steer**, **Queue** (with live queued message count), and **Interrupt** pills right above the agent composer. Automatically adapts to a compact **Send options** menu pill on mobile/compact layouts (or configurable in Settings).
- **Interactive Send Options popover & modal**: Preview your current draft, see live agent status, pick Steer / Queue / Interrupt with live shortcut badges, and manage queued messages (promote to Steer, promote to Interrupt, or withdraw back into the composer).
- **Native Paseo keybindings**: Registered via `client.addAction` and `client.addKeybinding`, so every shortcut appears in **Settings → Shortcuts** and updates live across the UI.
- **Command Center & slash commands**: Trigger any mode via Command Center or `/steer <msg>`, `/queue <msg>`, and `/interrupt <msg>`.
- **Host-synced Settings screen**: Configure layout style, visibility rules, per-button toggles (e.g., hide Steer if Enter already steers), optional Interrupt confirmation dialog, confirmation toasts, and focus behavior.

## Default shortcuts

All shortcuts can be customized in **Paseo → Settings → Shortcuts**:

| Action | Default shortcut | Behavior |
| --- | --- | --- |
| Send as Steer | `Mod+Alt+S` | Guide the running turn without stopping it |
| Send as Queue | `Alt+Enter` | Wait for the current turn to finish, then run |
| Send as Interrupt | `Alt+Shift+Enter` | Stop the running turn and start immediately |
| Open Send Options | `Mod+Alt+O` | Open the interactive Send Options picker modal |

## Installation

Install directly from GitHub on any Paseo host:

```bash
paseo plugin install git:benthecarman/paseo-send-options
```

## Local development

```bash
npm install
npm run typecheck
npm test

# Install local checkout into your Paseo daemon
paseo plugin install .

# Reload after edits
paseo plugin reload paseo-send-options
```
