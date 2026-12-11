Send Options adds direct controls, customizable keyboard shortcuts, Command Center actions, and slash commands for sending prompts to an agent as Steer, Queue, or Interrupt, regardless of your default send setting.

## How it works

Above every agent composer, Send Options can render quick-send pills for Steer, Queue, and Interrupt or collapse them into a single Send options menu pill. Clicking a pill while text is in the composer sends the current draft immediately with that behavior and clears the composer. Clicking a pill while the composer is empty opens a popover showing all three modes, your live keyboard shortcuts, agent status, and any queued messages.

When an agent has queued messages, the Send Options popover lists them and lets you promote a queued message to Steer or Interrupt, or withdraw it back into the composer.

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

- Display style: choose Auto (buttons on desktop, menu pill on compact layouts), Quick-send buttons, Quick-send buttons + menu pill, or Single menu pill.
- Visibility: choose Always on agent tabs, Only while agent is running (or queue active), or When typing a draft or agent is running.
- Quick-send buttons: toggle individual Steer, Queue, and Interrupt pills on or off. For example, hide Steer when your default send is already Steer.
- Confirm before Interrupt: require confirmation before interrupting a running turn.
- Show confirmation toast: show a brief toast after sending.
- Keep composer focused after send: return cursor focus to the composer after sending through the plugin.

## Limits

The Paseo plugin composer API exposes the text prompt (`composer.prompt`) and this plugin's own attachments, not built-in image or file attachments attached through Paseo's default composer picker. Sending a draft through Send Options sends the text prompt only.
