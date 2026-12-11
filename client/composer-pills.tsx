import type {
  PluginComposerPillItemProps,
  PluginComposerPillPopoverProps,
} from "@getpaseo/plugin/client";
import {
  useAgent,
  useComposers,
  usePaseo,
  useSettings,
} from "@getpaseo/plugin/client";
import { ComposerPill, Icon, Modal, useToast } from "@getpaseo/plugin/client/ui";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  SEND_BEHAVIOR_BY_ID,
  type SendBehavior,
} from "../shared/behaviors";
import {
  DEFAULT_SEND_OPTIONS_SETTINGS,
  sendOptionsSettings,
  type SendOptionsSettings,
} from "../shared/settings";
import {
  subscribeClientEvents,
  updateCachedSettings,
} from "./events";
import { SEND_OPTIONS_ICON } from "./icon";
import { sendComposerPrompt } from "./send-controller";
import { SendOptionsPanel } from "./send-options-panel";
import { useAgentQueue, useAgentSending } from "./use-agent-queue";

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

function shouldShowQuickButtons(
  settings: SendOptionsSettings,
  compact: boolean,
): boolean {
  if (settings.displayMode === "menu") return false;
  if (settings.displayMode === "auto" && compact) return false;
  return true;
}

function shouldShowMenuPill(
  settings: SendOptionsSettings,
  compact: boolean,
): boolean {
  if (settings.displayMode === "menu" || settings.displayMode === "both") {
    return true;
  }
  if (settings.displayMode === "auto" && compact) {
    return true;
  }
  return false;
}

function isBehaviorPillEnabled(
  settings: SendOptionsSettings,
  behavior: SendBehavior,
): boolean {
  switch (behavior) {
    case "steer":
      return settings.showSteerPill;
    case "queue":
      return settings.showQueuePill;
    case "interrupt":
      return settings.showInterruptPill;
  }
}

function SendOptionsPopover({
  agentId,
  theme,
  layout,
  close,
}: PluginComposerPillPopoverProps) {
  return (
    <SendOptionsPanel
      agentId={agentId}
      theme={theme}
      layout={layout}
      onClose={close}
    />
  );
}

function createQuickSendPill(behavior: SendBehavior) {
  const meta = SEND_BEHAVIOR_BY_ID[behavior];

  return function QuickSendPill({
    agentId,
    layout,
    openPopover,
  }: PluginComposerPillItemProps) {
    const settings = useResolvedSettings();
    const paseo = usePaseo();
    const agent = useAgent(agentId);
    const composer = useComposers({ agentId })[0] ?? null;
    const queue = useAgentQueue(agentId);
    const sending = useAgentSending(agentId);

    const hasDraft = (composer?.prompt.trim().length ?? 0) > 0;
    const isRunning = agent?.status === "running";

    if (
      !shouldShowQuickButtons(settings, layout.compact) ||
      !isBehaviorPillEnabled(settings, behavior) ||
      !isVisibilitySatisfied(settings, isRunning, hasDraft, queue.items.length)
    ) {
      return null;
    }

    const label =
      behavior === "queue" && queue.items.length > 0
        ? `${meta.label} · ${queue.items.length}`
        : meta.label;

    const title = hasDraft
      ? `${meta.actionTitle}: ${meta.shortDescription}`
      : `${meta.label} (open Send Options)`;

    const handlePress = () => {
      if (!hasDraft) {
        openPopover(SendOptionsPopover);
        return;
      }
      void sendComposerPrompt({
        agentId,
        agentStatus: agent?.status ?? null,
        behavior,
        composer,
        paseo,
        settings,
      });
    };

    return (
      <ComposerPill
        icon={meta.icon}
        label={label}
        title={title}
        disabled={sending}
        onPress={handlePress}
      />
    );
  };
}

export const SteerPillItem = createQuickSendPill("steer");
export const QueuePillItem = createQuickSendPill("queue");
export const InterruptPillItem = createQuickSendPill("interrupt");

/**
 * Serves two roles on every visible agent tab:
 * 1. Renders the "Send options" menu pill when configured (or on compact/mobile layouts).
 * 2. Hosts the per-agent toast bridge, keyboard-triggered Send Options modal, and
 *    optional Interrupt confirmation modal.
 */
export function SendOptionsMenuPillItem({
  agentId,
  theme,
  layout,
  openPopover,
}: PluginComposerPillItemProps) {
  const settings = useResolvedSettings();
  const paseo = usePaseo();
  const toast = useToast();
  const agent = useAgent(agentId);
  const composer = useComposers({ agentId })[0] ?? null;
  const queue = useAgentQueue(agentId);
  const sending = useAgentSending(agentId);

  const [pickerModalOpen, setPickerModalOpen] = useState(false);
  const [confirmPrompt, setConfirmPrompt] = useState<string | null>(null);

  useEffect(() => {
    return subscribeClientEvents((event) => {
      if (event.agentId !== agentId) return;
      switch (event.type) {
        case "open-picker":
          setPickerModalOpen(true);
          break;
        case "confirm-interrupt":
          setConfirmPrompt(event.prompt);
          break;
        case "toast":
          if (event.variant === "error") {
            toast.error(event.message);
          } else {
            toast.show(event.message, { variant: event.variant });
          }
          break;
      }
    });
  }, [agentId, toast]);

  const hasDraft = (composer?.prompt.trim().length ?? 0) > 0;
  const isRunning = agent?.status === "running";
  const showPill =
    shouldShowMenuPill(settings, layout.compact) &&
    isVisibilitySatisfied(settings, isRunning, hasDraft, queue.items.length);

  const label =
    queue.items.length > 0 ? `Send options · ${queue.items.length}` : "Send options";

  const fontSm = theme.fontSize?.sm ?? 12;
  const fontBase = theme.fontSize?.base ?? 14;

  const handleConfirmInterrupt = async () => {
    setConfirmPrompt(null);
    await sendComposerPrompt({
      agentId,
      agentStatus: agent?.status ?? null,
      behavior: "interrupt",
      composer,
      paseo,
      settings,
      skipInterruptConfirmation: true,
    });
  };

  return (
    <>
      {showPill ? (
        <ComposerPill
          icon={SEND_OPTIONS_ICON}
          label={label}
          title="Choose Steer, Queue, or Interrupt"
          disabled={sending}
          onPress={() => openPopover(SendOptionsPopover)}
        />
      ) : null}

      <Modal
        title="Send Options"
        icon={<Icon icon={SEND_OPTIONS_ICON} size={18} color={theme.colors.accent} />}
        open={pickerModalOpen}
        onOpenChange={setPickerModalOpen}
      >
        <Modal.Content contentContainerStyle={styles.modalBody}>
          <SendOptionsPanel
            agentId={agentId}
            theme={theme}
            layout={{ ...layout, compact: true }}
            onClose={() => setPickerModalOpen(false)}
          />
        </Modal.Content>
      </Modal>

      <Modal
        title="Interrupt running turn?"
        icon={<Icon name="Zap" size={18} color={theme.colors.statusDanger} />}
        open={confirmPrompt !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmPrompt(null);
        }}
      >
        <Modal.Content>
          <View style={styles.confirmContainer}>
            <Text
              style={[
                styles.confirmDescription,
                { color: theme.colors.foregroundMuted, fontSize: fontBase },
              ]}
            >
              This stops the agent's current turn and immediately starts a new turn with your message.
            </Text>
            {confirmPrompt ? (
              <View
                style={[
                  styles.confirmPreview,
                  {
                    backgroundColor: theme.colors.surface0,
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <Text
                  numberOfLines={4}
                  style={[
                    styles.confirmPreviewText,
                    { color: theme.colors.foreground, fontSize: fontSm },
                  ]}
                >
                  {confirmPrompt.trim()}
                </Text>
              </View>
            ) : null}
            <View style={styles.confirmActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel interrupt"
                onPress={() => setConfirmPrompt(null)}
                style={({ pressed }) => [
                  styles.confirmButton,
                  {
                    backgroundColor: theme.colors.surface2,
                    borderColor: theme.colors.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.confirmButtonLabel,
                    { color: theme.colors.foreground, fontSize: fontBase },
                  ]}
                >
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Interrupt and send now"
                disabled={sending}
                onPress={() => void handleConfirmInterrupt()}
                style={({ pressed }) => [
                  styles.confirmButton,
                  {
                    backgroundColor: theme.colors.statusDanger,
                    borderColor: theme.colors.statusDanger,
                    opacity: sending ? 0.6 : pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Icon name="Zap" size={14} color={theme.colors.accentForeground} />
                <Text
                  style={[
                    styles.confirmButtonLabel,
                    { color: theme.colors.accentForeground, fontSize: fontBase },
                  ]}
                >
                  Interrupt now
                </Text>
              </Pressable>
            </View>
          </View>
        </Modal.Content>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  modalBody: {
    padding: 0,
  },
  confirmContainer: {
    gap: 14,
  },
  confirmDescription: {
    lineHeight: 20,
  },
  confirmPreview: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
  confirmPreviewText: {
    lineHeight: 18,
  },
  confirmActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
  },
  confirmButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
  },
  confirmButtonLabel: {
    fontWeight: "600",
  },
});
