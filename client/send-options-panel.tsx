import type { PaseoAgentQueueItem } from "@getpaseo/client";
import type { PluginHostProps } from "@getpaseo/plugin/client";
import { useAgent, useComposers, usePaseo } from "@getpaseo/plugin/client";
import { Icon, Shortcut, useToast } from "@getpaseo/plugin/client/ui";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  getBehaviorColor,
  SEND_BEHAVIORS,
  type SendBehavior,
} from "../shared/behaviors";
import { sendComposerPrompt } from "./send-controller";
import { useAgentQueue, useAgentSending } from "./use-agent-queue";

export interface SendOptionsPanelProps {
  readonly agentId: string;
  readonly theme: PluginHostProps["theme"];
  readonly layout: PluginHostProps["layout"];
  readonly onClose: () => void;
}

function formatStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case "running":
      return "Running";
    case "idle":
      return "Idle";
    case "initializing":
      return "Starting";
    case "error":
      return "Error";
    case "closed":
      return "Closed";
    default:
      return "Unknown";
  }
}

export function SendOptionsPanel({
  agentId,
  theme,
  layout,
  onClose,
}: SendOptionsPanelProps) {
  const paseo = usePaseo();
  const toast = useToast();
  const agent = useAgent(agentId);
  const composers = useComposers({ agentId });
  const composer = composers[0] ?? null;
  const queue = useAgentQueue(agentId);
  const sending = useAgentSending(agentId);
  const [busyQueueId, setBusyQueueId] = useState<string | null>(null);

  const prompt = composer?.prompt ?? "";
  const trimmedPrompt = prompt.trim();
  const hasDraft = trimmedPrompt.length > 0;
  const isRunning = agent?.status === "running";

  const fontSm = theme.fontSize?.sm ?? 12;
  const fontBase = theme.fontSize?.base ?? 14;

  const statusColor = useMemo(() => {
    if (agent?.status === "running") return theme.colors.accent;
    if (agent?.status === "error") return theme.colors.statusDanger;
    if (agent?.status === "idle") return theme.colors.statusSuccess;
    return theme.colors.foregroundMuted;
  }, [agent?.status, theme.colors]);

  const handleSend = async (behavior: SendBehavior) => {
    if (!hasDraft || sending) return;
    const result = await sendComposerPrompt({
      agentId,
      agentStatus: agent?.status ?? null,
      behavior,
      composer,
      paseo,
    });
    if (result.status === "sent" || result.status === "needs-confirmation") {
      onClose();
    }
  };

  const handleFocusComposer = () => {
    onClose();
    if (composer) {
      void composer.focus().catch(() => {});
    }
  };

  const handlePromoteQueued = async (
    item: PaseoAgentQueueItem,
    behavior: "steer" | "interrupt",
  ) => {
    if (busyQueueId) return;
    setBusyQueueId(item.id);
    try {
      const result = await paseo.agents.ref(agentId).queue.promote(item.id, behavior);
      if (result.promoted) {
        toast.show(
          behavior === "steer"
            ? "Promoted queued message to Steer"
            : "Promoted queued message to Interrupt",
          { variant: "success" },
        );
      } else {
        toast.show("Queued message is already dispatching", { variant: "info" });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to promote message");
    } finally {
      setBusyQueueId(null);
    }
  };

  const handleWithdrawQueued = async (item: PaseoAgentQueueItem) => {
    if (busyQueueId) return;
    setBusyQueueId(item.id);
    try {
      const result = await paseo.agents.ref(agentId).queue.withdraw(item.id);
      if (result.withdrawn) {
        if (composer && composer.prompt.trim().length === 0) {
          composer.setPrompt(result.item.text);
          toast.show("Withdrew message back to composer", { variant: "info" });
        } else {
          toast.show("Withdrew queued message", { variant: "info" });
        }
      } else {
        toast.show("Queued message is already dispatching", { variant: "info" });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to withdraw message");
    } finally {
      setBusyQueueId(null);
    }
  };

  const containerWidth = layout.compact ? undefined : 360;

  return (
    <View
      style={[
        styles.container,
        containerWidth ? { width: containerWidth } : undefined,
        { backgroundColor: theme.colors.surface1 },
      ]}
    >
      {/* Header: title + live agent status */}
      <View style={styles.headerRow}>
        <View style={styles.headerTitleGroup}>
          <Text
            style={[
              styles.headerTitle,
              { color: theme.colors.foreground, fontSize: fontBase },
            ]}
          >
            Send Options
          </Text>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: theme.colors.surface2,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text
              style={[
                styles.statusText,
                { color: theme.colors.foregroundMuted, fontSize: fontSm - 1 },
              ]}
            >
              {formatStatusLabel(agent?.status)}
            </Text>
          </View>
        </View>
        {queue.items.length > 0 ? (
          <View
            style={[
              styles.queueCountBadge,
              {
                backgroundColor: theme.colors.surface2,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Icon name="ListEnd" size={12} color={theme.colors.statusWarning} />
            <Text
              style={[
                styles.queueCountText,
                { color: theme.colors.foreground, fontSize: fontSm - 1 },
              ]}
            >
              {queue.items.length} queued
            </Text>
          </View>
        ) : null}
      </View>

      {/* Draft preview or empty-state prompt */}
      <View
        style={[
          styles.draftBox,
          {
            backgroundColor: theme.colors.surface0,
            borderColor: theme.colors.border,
          },
        ]}
      >
        {hasDraft ? (
          <>
            <Text
              style={[
                styles.draftLabel,
                { color: theme.colors.foregroundMuted, fontSize: fontSm - 1 },
              ]}
            >
              Draft ready to send
            </Text>
            <Text
              numberOfLines={2}
              style={[
                styles.draftText,
                { color: theme.colors.foreground, fontSize: fontSm },
              ]}
            >
              {trimmedPrompt}
            </Text>
          </>
        ) : (
          <View style={styles.emptyDraftRow}>
            <Text
              style={[
                styles.emptyDraftText,
                { color: theme.colors.foregroundMuted, fontSize: fontSm },
              ]}
            >
              Type a message in the composer to send with a chosen mode.
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Focus composer"
              onPress={handleFocusComposer}
              style={({ pressed }) => [
                styles.focusButton,
                {
                  backgroundColor: theme.colors.surface2,
                  borderColor: theme.colors.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.focusButtonText,
                  { color: theme.colors.foreground, fontSize: fontSm - 1 },
                ]}
              >
                Focus
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Idle notice when agent is not mid-turn */}
      {!isRunning ? (
        <Text
          style={[
            styles.idleNote,
            { color: theme.colors.foregroundMuted, fontSize: fontSm - 1 },
          ]}
        >
          Agent is not running a turn right now, so all options send immediately.
        </Text>
      ) : null}

      {/* The 3 Send Options */}
      <View style={styles.optionsList}>
        {SEND_BEHAVIORS.map((behavior) => {
          const accentColor = getBehaviorColor(theme, behavior.tone);
          const disabled = !hasDraft || sending;
          return (
            <Pressable
              key={behavior.id}
              accessibilityRole="button"
              accessibilityLabel={behavior.actionTitle}
              accessibilityState={{ disabled }}
              disabled={disabled}
              onPress={() => void handleSend(behavior.id)}
              style={({ pressed }) => [
                styles.optionCard,
                {
                  backgroundColor: pressed ? theme.colors.surface2 : theme.colors.surface0,
                  borderColor: theme.colors.border,
                  opacity: disabled ? 0.55 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.optionIconBox,
                  {
                    backgroundColor: theme.colors.surface2,
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <Icon name={behavior.icon} size={16} color={accentColor} />
              </View>
              <View style={styles.optionCopy}>
                <View style={styles.optionTopRow}>
                  <Text
                    style={[
                      styles.optionTitle,
                      { color: theme.colors.foreground, fontSize: fontBase },
                    ]}
                  >
                    {behavior.label}
                  </Text>
                  <Shortcut action={behavior.actionId} />
                </View>
                <Text
                  numberOfLines={2}
                  style={[
                    styles.optionDescription,
                    { color: theme.colors.foregroundMuted, fontSize: fontSm },
                  ]}
                >
                  {behavior.shortDescription}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Queued messages section when messages are waiting */}
      {queue.items.length > 0 ? (
        <View
          style={[
            styles.queueSection,
            { borderTopColor: theme.colors.border },
          ]}
        >
          <Text
            style={[
              styles.sectionLabel,
              { color: theme.colors.foregroundMuted, fontSize: fontSm - 1 },
            ]}
          >
            Queued messages ({queue.items.length})
          </Text>
          <View style={styles.queueList}>
            {queue.items.slice(0, 4).map((item) => {
              const itemBusy = busyQueueId === item.id || item.state === "dispatching";
              return (
                <View
                  key={item.id}
                  style={[
                    styles.queueCard,
                    {
                      backgroundColor: theme.colors.surface0,
                      borderColor: theme.colors.border,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={2}
                    style={[
                      styles.queueText,
                      { color: theme.colors.foreground, fontSize: fontSm },
                    ]}
                  >
                    {item.text}
                  </Text>
                  <View style={styles.queueActionsRow}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Promote queued message to Steer"
                      disabled={itemBusy}
                      onPress={() => void handlePromoteQueued(item, "steer")}
                      style={({ pressed }) => [
                        styles.queueActionChip,
                        {
                          backgroundColor: theme.colors.surface2,
                          borderColor: theme.colors.border,
                          opacity: itemBusy ? 0.5 : pressed ? 0.75 : 1,
                        },
                      ]}
                    >
                      <Icon name="Navigation" size={11} color={theme.colors.accent} />
                      <Text
                        style={[
                          styles.queueActionLabel,
                          { color: theme.colors.foreground, fontSize: fontSm - 1 },
                        ]}
                      >
                        Steer
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Promote queued message to Interrupt"
                      disabled={itemBusy}
                      onPress={() => void handlePromoteQueued(item, "interrupt")}
                      style={({ pressed }) => [
                        styles.queueActionChip,
                        {
                          backgroundColor: theme.colors.surface2,
                          borderColor: theme.colors.border,
                          opacity: itemBusy ? 0.5 : pressed ? 0.75 : 1,
                        },
                      ]}
                    >
                      <Icon name="Zap" size={11} color={theme.colors.statusDanger} />
                      <Text
                        style={[
                          styles.queueActionLabel,
                          { color: theme.colors.foreground, fontSize: fontSm - 1 },
                        ]}
                      >
                        Interrupt
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Withdraw queued message"
                      disabled={itemBusy}
                      onPress={() => void handleWithdrawQueued(item)}
                      style={({ pressed }) => [
                        styles.queueActionChip,
                        {
                          backgroundColor: theme.colors.surface2,
                          borderColor: theme.colors.border,
                          opacity: itemBusy ? 0.5 : pressed ? 0.75 : 1,
                        },
                      ]}
                    >
                      <Icon name="Undo2" size={11} color={theme.colors.foregroundMuted} />
                      <Text
                        style={[
                          styles.queueActionLabel,
                          { color: theme.colors.foregroundMuted, fontSize: fontSm - 1 },
                        ]}
                      >
                        Withdraw
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
            {queue.items.length > 4 ? (
              <Text
                style={[
                  styles.moreQueuedText,
                  { color: theme.colors.foregroundMuted, fontSize: fontSm - 1 },
                ]}
              >
                +{queue.items.length - 4} more in queue
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Subtle shortcut customization hint */}
      <Text
        style={[
          styles.footerHint,
          { color: theme.colors.foregroundMuted, fontSize: fontSm - 1 },
        ]}
      >
        Customize shortcuts in Settings → Shortcuts, or use /steer, /queue, /interrupt.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 12,
    gap: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  headerTitleGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerTitle: {
    fontWeight: "600",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontWeight: "500",
  },
  queueCountBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  queueCountText: {
    fontWeight: "500",
  },
  draftBox: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 3,
  },
  draftLabel: {
    fontWeight: "500",
  },
  draftText: {
    lineHeight: 17,
  },
  emptyDraftRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  emptyDraftText: {
    flex: 1,
    lineHeight: 16,
  },
  focusButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
  },
  focusButtonText: {
    fontWeight: "600",
  },
  idleNote: {
    lineHeight: 15,
  },
  optionsList: {
    gap: 8,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  optionIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  optionCopy: {
    flex: 1,
    gap: 2,
  },
  optionTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  optionTitle: {
    fontWeight: "600",
  },
  optionDescription: {
    lineHeight: 16,
  },
  queueSection: {
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 8,
  },
  sectionLabel: {
    fontWeight: "600",
  },
  queueList: {
    gap: 6,
  },
  queueCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    gap: 6,
  },
  queueText: {
    lineHeight: 16,
  },
  queueActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  queueActionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  queueActionLabel: {
    fontWeight: "500",
  },
  moreQueuedText: {
    textAlign: "center",
  },
  footerHint: {
    lineHeight: 15,
  },
});
