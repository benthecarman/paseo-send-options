<p align="center">
  <img src="assets/icon.png" alt="Send Options logo" width="128" height="128" />
</p>

# Send Options (`paseo-send-options`)

A [Paseo](https://paseo.sh) plugin that gives you both **customizable keybindings** and **in-composer dropdown controls** to choose between **Steer**, **Queue**, and **Interrupt** on every send — without changing your default Enter behavior or adding floating pills above the composer.

## Features

- **In-composer dropdown controls**: Lives directly inside the agent composer's bottom toolbar, with four configurable styles in **Settings → Send Options**:
  1. **Send as dropdown** *(default)* — Pick **Steer**, **Queue**, or **Interrupt** to send immediately in one step (plus **Manage queue** when messages are queued).
  2. **Mode dropdown + Send button** — Pick a per-agent send mode in the dropdown and send with the adjacent button.
  3. **Send Options picker button** — Opens the full modal with all three modes, live shortcut badges, and queued message management.
  4. **Hidden** — Use keyboard shortcuts, Command Center, and slash commands only.
- **Live queue management**: Inspect queued messages and promote them to **Steer** or **Interrupt**, or **Withdraw** them back into the composer.
- **Native Paseo keybindings**: Registered via `client.addAction` and `client.addKeybinding`, so every shortcut appears in **Settings → Shortcuts** and updates live across the UI.
- **Command Center & slash commands**: Trigger any mode via Command Center or `/steer <msg>`, `/queue <msg>`, and `/interrupt <msg>`.
- **Host-synced Settings screen**: Configure toolbar control style, visibility rules, optional Interrupt confirmation dialog, confirmation toasts, and focus behavior.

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
