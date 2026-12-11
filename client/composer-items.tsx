import type { PluginComposerItemProps } from "@getpaseo/plugin/client";
import {
  useAgent,
  useComposer,
  useComposers,
  usePaseo,
  useSettings,
} from "@getpaseo/plugin/client";
import { Action, Select } from "@getpaseo/plugin/client/ui";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  SEND_BEHAVIOR_BY_ID,
  SEND_BEHAVIORS,
  type SendBehavior,
} from "../shared/behaviors";
import {
  DEFAULT_SEND_OPTIONS_SETTINGS,
  sendOptionsSettings,
  type SendOptionsSettings,
} from "../shared/settings";
import {
  getSelectedBehavior,
  resolveAgentIdForComposer,
  setSelectedBehavior,
  subscribeComposerRegistry,
} from "./composer-registry";
import { emitClientEvent, updateCachedSettings } from "./events";
import { sendComposerPrompt } from "./send-controller";
import { useAgentQueue, useAgentSending } from "./use-agent-queue";

type SendAsDropdownValue = SendBehavior | "manage-queue";

function useResolvedSettings(): SendOptionsSettings {
  const settings = useSettings(sendOptionsSettings);
  const values =
    settings.status === "ready" ? settings.values : DEFAULT_SEND_OPTIONS_SETTINGS;

  useEffect(() => {
    if (settings.status === "ready") {
      updateCachedSettings(settings.values);
    }
  }, [settings]);

  return values;
}

function useResolvedAgentId(): string | null {
  const composer = useComposer();
  const focusedComposer = useComposers({ focused: true })[0] ?? null;

  return useSyncExternalStore(
    subscribeComposerRegistry,
    () => resolveAgentIdForComposer(composer, focusedComposer),
    () => null,
  );
}

function useSelectedAgentBehavior(
  agentId: string,
  fallback: SendBehavior,
): SendBehavior {
  return useSyncExternalStore(
    subscribeComposerRegistry,
    () => getSelectedBehavior(agentId, fallback),
    () => fallback,
  );
}

function isVisibilitySatisfied(
  settings: SendOptionsSettings,
  isRunning: boolean,
  hasDraft: boolean,
  queueCount: number,
): boolean {
  switch (settings.visibility) {
    case "always":
      return true;
    case "running":
      return isRunning || queueCount > 0;
    case "draft-or-running":
      return isRunning || hasDraft || queueCount > 0;
  }
}

function SendAsDropdownForAgent({
  agentId,
  settings,
}: {
  readonly agentId: string;
  readonly settings: SendOptionsSettings;
}) {
  const composer = useComposer();
  const paseo = usePaseo();
  const agent = useAgent(agentId);
  const queue = useAgentQueue(agentId);
  const sending = useAgentSending(agentId);
  const selectedBehavior = useSelectedAgentBehavior(agentId, settings.defaultMode);
  const [activeSendBehavior, setActiveSendBehavior] = useState<SendBehavior | null>(null);

  const hasDraft = composer.prompt.trim().length > 0;
  const isRunning = agent?.status === "running";
  const queueCount = queue.items.length;

  const sendAsOptions = useMemo(() => {
    const base: Array<{
      value: SendAsDropdownValue;
      label: string;
      description?: string;
    }> = SEND_BEHAVIORS.map((behavior) => ({
      value: behavior.id,
      label: behavior.label,
      description: behavior.shortDescription,
    }));

    if (queueCount > 0) {
      base.push({
        value: "manage-queue",
        label: `Manage queue (${queueCount})`,
        description: "Steer, interrupt, or withdraw queued messages",
      });
    }
    return base;
  }, [queueCount]);

  const modeSelectorOptions = useMemo(
    () =>
      SEND_BEHAVIORS.map((behavior) => ({
        value: behavior.id,
        label: behavior.label,
        description: behavior.shortDescription,
      })),
    [],
  );

  if (
    settings.toolbarStyle === "hidden" ||
    !isVisibilitySatisfied(settings, isRunning, hasDraft, queueCount)
  ) {
    return null;
  }

  if (settings.toolbarStyle === "picker-button") {
    const defaultMeta = SEND_BEHAVIOR_BY_ID[settings.defaultMode];
    const title =
      queueCount > 0 ? `${defaultMeta.label} · ${queueCount}` : defaultMeta.label;
    return (
      <Action
        title={title}
        icon={defaultMeta.icon}
        disabled={sending}
        onPress={() => {
          emitClientEvent({
            type: "open-picker",
            agentId,
          });
        }}
      />
    );
  }

  if (settings.toolbarStyle === "dropdown-with-button") {
    const selectedMeta = SEND_BEHAVIOR_BY_ID[selectedBehavior];
    return (
      <Select<SendBehavior>
        title="Send mode"
        icon={selectedMeta.icon}
        value={selectedBehavior}
        options={modeSelectorOptions}
        disabled={sending}
        onValueChange={({ value }) => {
          setSelectedBehavior(agentId, value);
        }}
      />
    );
  }

  // Default: "dropdown-send" — shows the current mode's Lucide icon and label.
  // Picking another mode sends immediately when text is present (or previews the mode while sending),
  // then returns to the configured default mode so the control matches Enter and stays one-click reusable.
  const displayedMode = activeSendBehavior ?? settings.defaultMode;
  const displayedMeta = SEND_BEHAVIOR_BY_ID[displayedMode];
  const title = queueCount > 0 ? `Send mode · ${queueCount} queued` : "Send mode";

  return (
    <Select<SendAsDropdownValue>
      title={title}
      icon={displayedMeta.icon}
      value={displayedMode}
      options={sendAsOptions}
      disabled={sending}
      onValueChange={async ({ value }) => {
        if (value === "manage-queue") {
          emitClientEvent({
            type: "open-picker",
            agentId,
          });
          return;
        }
        setActiveSendBehavior(value);
        try {
          await sendComposerPrompt({
            agentId,
            agentStatus: agent?.status ?? null,
            behavior: value,
            composer,
            paseo,
            settings,
          });
        } finally {
          setActiveSendBehavior(null);
        }
      }}
    />
  );
}

function SendActionForAgent({
  agentId,
  settings,
}: {
  readonly agentId: string;
  readonly settings: SendOptionsSettings;
}) {
  const composer = useComposer();
  const paseo = usePaseo();
  const agent = useAgent(agentId);
  const queue = useAgentQueue(agentId);
  const sending = useAgentSending(agentId);
  const selectedBehavior = useSelectedAgentBehavior(agentId, settings.defaultMode);

  const hasDraft = composer.prompt.trim().length > 0;
  const isRunning = agent?.status === "running";

  if (
    settings.toolbarStyle !== "dropdown-with-button" ||
    !isVisibilitySatisfied(settings, isRunning, hasDraft, queue.items.length)
  ) {
    return null;
  }

  const meta = SEND_BEHAVIOR_BY_ID[selectedBehavior];
  return (
    <Action
      title={`Send (${meta.label})`}
      icon="SendHorizontal"
      disabled={sending || !hasDraft}
      onPress={async () => {
        await sendComposerPrompt({
          agentId,
          agentStatus: agent?.status ?? null,
          behavior: selectedBehavior,
          composer,
          paseo,
          settings,
        });
      }}
    />
  );
}

export function SendDropdownComposerItem(_props: PluginComposerItemProps) {
  const composer = useComposer();
  const settings = useResolvedSettings();
  const agentId = useResolvedAgentId();

  if (composer.context !== "agent" || !agentId) {
    return null;
  }

  return <SendAsDropdownForAgent agentId={agentId} settings={settings} />;
}

export function SendActionComposerItem(_props: PluginComposerItemProps) {
  const composer = useComposer();
  const settings = useResolvedSettings();
  const agentId = useResolvedAgentId();

  if (composer.context !== "agent" || !agentId) {
    return null;
  }

  return <SendActionForAgent agentId={agentId} settings={settings} />;
}
