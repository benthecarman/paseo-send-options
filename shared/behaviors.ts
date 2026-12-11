import type { PluginTheme } from "@getpaseo/plugin";

export type SendBehavior = "steer" | "queue" | "interrupt";

export type SendActionId =
  | "send.steer"
  | "send.queue"
  | "send.interrupt"
  | "picker.open";

export type SendBehaviorTone = "accent" | "warning" | "danger";

export interface SendBehaviorMeta {
  readonly id: SendBehavior;
  readonly actionId: Exclude<SendActionId, "picker.open">;
  readonly commandCenterId: string;
  readonly pillId: string;
  readonly slashCommand: SendBehavior;
  readonly label: string;
  readonly actionTitle: string;
  readonly shortDescription: string;
  readonly runningHint: string;
  readonly icon: string;
  readonly defaultCombo: string;
  readonly tone: SendBehaviorTone;
  readonly keywords: readonly string[];
}

export const SEND_BEHAVIORS: readonly SendBehaviorMeta[] = [
  {
    id: "steer",
    actionId: "send.steer",
    commandCenterId: "send-steer",
    pillId: "send-steer",
    slashCommand: "steer",
    label: "Steer",
    actionTitle: "Send as Steer",
    shortDescription: "Guide the active turn without stopping it",
    runningHint: "Joins the running turn (or queues if the provider cannot steer).",
    icon: "Navigation",
    defaultCombo: "Mod+Alt+S",
    tone: "accent",
    keywords: ["send", "steer", "guide", "redirect", "turn", "active"],
  },
  {
    id: "queue",
    actionId: "send.queue",
    commandCenterId: "send-queue",
    pillId: "send-queue",
    slashCommand: "queue",
    label: "Queue",
    actionTitle: "Send as Queue",
    shortDescription: "Wait for the current turn to finish, then run",
    runningHint: "Adds your prompt to the agent's queue behind the active turn.",
    icon: "ListEnd",
    defaultCombo: "Alt+Enter",
    tone: "warning",
    keywords: ["send", "queue", "enqueue", "wait", "after", "later", "next"],
  },
  {
    id: "interrupt",
    actionId: "send.interrupt",
    commandCenterId: "send-interrupt",
    pillId: "send-interrupt",
    slashCommand: "interrupt",
    label: "Interrupt",
    actionTitle: "Send as Interrupt",
    shortDescription: "Stop the running turn and start immediately",
    runningHint: "Cancels the running turn and starts a new turn with your prompt.",
    icon: "Zap",
    defaultCombo: "Alt+Shift+Enter",
    tone: "danger",
    keywords: ["send", "interrupt", "stop", "cancel", "replace", "now", "urgent"],
  },
] as const;

export const SEND_BEHAVIOR_BY_ID: Readonly<Record<SendBehavior, SendBehaviorMeta>> = {
  steer: SEND_BEHAVIORS[0],
  queue: SEND_BEHAVIORS[1],
  interrupt: SEND_BEHAVIORS[2],
};

export const PICKER_ACTION = {
  id: "picker.open" as const,
  commandCenterId: "open-send-options",
  pillId: "send-options",
  title: "Open Send Options",
  defaultCombo: "Mod+Alt+O",
  keywords: ["send", "options", "picker", "menu", "steer", "queue", "interrupt", "mode"],
} as const;

export function getBehaviorColor(theme: PluginTheme, tone: SendBehaviorTone): string {
  switch (tone) {
    case "accent":
      return theme.colors.accent;
    case "warning":
      return theme.colors.statusWarning;
    case "danger":
      return theme.colors.statusDanger;
  }
}
