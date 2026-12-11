Send Options adds a dropdown control inside the agent composer toolbar, customizable keyboard shortcuts, Command Center actions, and slash commands for sending prompts as Steer, Queue, or Interrupt, regardless of your default send setting.

## How it works

Inside an agent's composer toolbar, Send Options renders a native dropdown (or picker button, configurable in settings) with no floating pills above the composer. By default, choosing Steer, Queue, or Interrupt from the Send as dropdown immediately sends the current draft with that delivery behavior and clears the composer.

You can switch the toolbar control in Settings -> Send Options between a one-step Send as dropdown, a persistent Mode dropdown paired with a Send button, a single Send Options picker button that opens a modal with live shortcuts and queued messages, or hidden (shortcuts and slash commands only).

When an agent has queued messages, the dropdown includes a Manage queue option that opens the Send Options modal so you can promote queued messages to Steer or Interrupt, or withdraw them back into the composer.

You can also invoke any send mode from the keyboard, Command Center, or by prefixing a prompt with `/steer`, `/queue`, or `/interrupt`.

## Requirements

Requires Paseo 0.21.0 or later.

## Shortcuts

All four actions are native Paseo actions and can be rebound under Settings -> Shortcuts:

- Send as Steer (`Mod+Alt+S`): sends the composer prompt with `steer`.
- Send as Queue (`Alt+Enter`): sends the composer prompt with `queue`.
- Send as Interrupt (`Alt+Shift+Enter`): sends the composer prompt with `interrupt`.
- Open Send Options (`Mod+Alt+O`): opens the interactive Send Options modal for the active agent.

## Settings

Settings are stored on the Paseo host and synced across connected clients under Settings -> Send Options:

- Control style: choose Send as dropdown (one-step send), Mode dropdown + Send button, Send Options picker button, or Hidden.
- Visibility: choose Always on agent tabs, Only while agent is running (or queue active), or When typing a draft or agent is running.
- Confirm before Interrupt: require confirmation before interrupting a running turn.
- Show confirmation toast: show a brief toast after sending.
- Keep composer focused after send: return cursor focus to the composer after sending through the plugin.

## Limits

The Paseo plugin composer API exposes the text prompt (`composer.prompt`) and this plugin's own attachments, not built-in image or file attachments attached through Paseo's default composer picker. Sending a draft through Send Options sends the text prompt only.
