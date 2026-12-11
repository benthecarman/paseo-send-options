import type { PluginClientContext } from "@getpaseo/plugin/client";
import {
  InterruptPillItem,
  QueuePillItem,
  SendOptionsMenuPillItem,
  SteerPillItem,
} from "./client/composer-pills";
import { emitClientEvent } from "./client/events";
import { SEND_OPTIONS_ICON } from "./client/icon";
import { sendComposerPrompt, sendDirectText } from "./client/send-controller";
import { SendOptionsSettingsScreen } from "./client/settings-screen";
import {
  PICKER_ACTION,
  SEND_BEHAVIOR_BY_ID,
  SEND_BEHAVIORS,
} from "./shared/behaviors";

export default function contribute(client: PluginClientContext) {
  const cleanups: Array<() => void | Promise<void>> = [];

  // 1. Register direct send actions, default keybindings, Command Center entries, and slash commands.
  for (const behavior of SEND_BEHAVIORS) {
    cleanups.push(
      client.addAction({
        id: behavior.actionId,
        title: behavior.actionTitle,
        icon: behavior.icon,
        context: "agent",
        run: async ({ agent, paseo, composers }) => {
          const composer = composers({ agentId: agent.id })[0] ?? null;
          await sendComposerPrompt({
            agentId: agent.id,
            agentStatus: agent.status,
            behavior: behavior.id,
            composer,
            paseo,
          });
        },
      }),
    );

    cleanups.push(
      client.addKeybinding({
        action: behavior.actionId,
        combo: behavior.defaultCombo,
      }),
    );

    cleanups.push(
      client.addCommandCenterItem({
        id: behavior.commandCenterId,
        action: behavior.actionId,
        keywords: behavior.keywords,
      }),
    );

    cleanups.push(
      client.addSlashCommand({
        name: behavior.slashCommand,
        description: behavior.shortDescription,
        argumentHint: "<message>",
        context: "agent",
        onSubmit: async ({ agent, paseo, args }) => {
          await sendDirectText({
            agentId: agent.id,
            agentStatus: agent.status,
            behavior: behavior.id,
            text: args,
            paseo,
          });
        },
      }),
    );
  }

  // 2. Register interactive Send Options picker action, keybinding, and Command Center entry.
  cleanups.push(
    client.addAction({
      id: PICKER_ACTION.id,
      title: PICKER_ACTION.title,
      icon: SEND_OPTIONS_ICON,
      context: "agent",
      run: ({ agent }) => {
        emitClientEvent({
          type: "open-picker",
          agentId: agent.id,
        });
      },
    }),
  );

  cleanups.push(
    client.addKeybinding({
      action: PICKER_ACTION.id,
      combo: PICKER_ACTION.defaultCombo,
    }),
  );

  cleanups.push(
    client.addCommandCenterItem({
      id: PICKER_ACTION.commandCenterId,
      action: PICKER_ACTION.id,
      keywords: PICKER_ACTION.keywords,
    }),
  );

  // 3. Register above-composer visual controls (Steer, Queue, Interrupt + Send Options menu/modal host).
  cleanups.push(
    client.addComposerPillItem({
      id: SEND_BEHAVIOR_BY_ID.steer.pillId,
      title: SEND_BEHAVIOR_BY_ID.steer.actionTitle,
      Component: SteerPillItem,
    }),
  );

  cleanups.push(
    client.addComposerPillItem({
      id: SEND_BEHAVIOR_BY_ID.queue.pillId,
      title: SEND_BEHAVIOR_BY_ID.queue.actionTitle,
      Component: QueuePillItem,
    }),
  );

  cleanups.push(
    client.addComposerPillItem({
      id: SEND_BEHAVIOR_BY_ID.interrupt.pillId,
      title: SEND_BEHAVIOR_BY_ID.interrupt.actionTitle,
      Component: InterruptPillItem,
    }),
  );

  cleanups.push(
    client.addComposerPillItem({
      id: PICKER_ACTION.pillId,
      title: "Send Options",
      Component: SendOptionsMenuPillItem,
    }),
  );

  // 4. Register plugin Settings screen.
  cleanups.push(
    client.addSettingsScreen({
      id: "preferences",
      title: "Send Options",
      icon: SEND_OPTIONS_ICON,
      Component: SendOptionsSettingsScreen,
    }),
  );

  return async () => {
    for (const cleanup of cleanups) {
      await cleanup();
    }
  };
}
