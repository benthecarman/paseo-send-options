Send Options adds customizable keyboard shortcuts, Command Center actions, slash commands, and an on-demand picker modal for sending prompts to an agent as Steer, Queue, or Interrupt, regardless of your default send setting. It adds no permanent UI controls to the composer.

## How it works

While composing a message in an agent tab, press a shortcut to send the current draft with an explicit delivery behavior (`steer`, `queue`, or `interrupt`) and clear the composer. You can also press `Mod+Alt+O` to open the Send Options modal, which displays all three modes with your live shortcuts and lets you promote or withdraw queued messages.

You can also prefix a message with `/steer`, `/queue`, or `/interrupt` directly in the composer, or invoke any action from the Command Center.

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

- Confirm before Interrupt: require confirmation before interrupting a running turn.
- Show confirmation toast: show a brief toast after sending.
- Keep composer focused after send: return cursor focus to the composer after sending with a shortcut.

## Limits

The Paseo plugin composer API exposes the text prompt (`composer.prompt`) and this plugin's own attachments, not built-in image or file attachments attached through Paseo's default composer picker. Sending a draft through Send Options sends the text prompt only.
