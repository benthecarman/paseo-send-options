<p align="center">
  <img src="assets/icon.png" alt="Send Options logo" width="128" height="128" />
</p>

# Send Options (`paseo-send-options`)

A lightweight, zero-clutter [Paseo](https://paseo.sh) plugin that adds **customizable keyboard shortcuts**, **Command Center actions**, **slash commands**, and an on-demand **Send Options modal** to choose between **Steer**, **Queue**, and **Interrupt** on every send — without changing your default Enter behavior or adding permanent UI to the composer.

## Features

- **Native Paseo keybindings**: Registered via `client.addAction` and `client.addKeybinding`, so every shortcut appears in **Settings → Shortcuts** and can be rebound to whatever you prefer.
- **On-demand Send Options modal (`Mod+Alt+O`)**: Preview your draft, trigger Steer / Queue / Interrupt with live shortcut badges, and manage queued messages (promote to Steer, promote to Interrupt, or withdraw back into the composer).
- **Command Center & slash commands**: Trigger any mode via Command Center or `/steer <msg>`, `/queue <msg>`, and `/interrupt <msg>`.
- **Host-synced Settings screen**: Toggle optional Interrupt confirmation, confirmation toasts, and post-send composer focus, and inspect your active bindings.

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
