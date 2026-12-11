import type { PluginAgentSnapshot } from "@getpaseo/plugin";
import type {
  PluginComposer,
  PluginPaseoApi,
} from "@getpaseo/plugin/client";
import type { SendBehavior } from "../shared/behaviors";
import type { SendOptionsSettings } from "../shared/settings";
import {
  emitClientEvent,
  getCachedSettings,
  isAgentSending,
  setAgentSending,
} from "./events";

export interface SendPromptInput {
  readonly agentId: string;
  readonly agentStatus?: PluginAgentSnapshot["status"] | null;
  readonly behavior: SendBehavior;
  readonly composer: PluginComposer | null | undefined;
  readonly paseo: PluginPaseoApi;
  readonly settings?: SendOptionsSettings;
  readonly skipInterruptConfirmation?: boolean;
}

export interface SendDirectTextInput {
  readonly agentId: string;
  readonly agentStatus?: PluginAgentSnapshot["status"] | null;
  readonly behavior: SendBehavior;
  readonly text: string;
  readonly paseo: PluginPaseoApi;
  readonly settings?: SendOptionsSettings;
}

export type SendOutcome =
  | { readonly status: "sent" }
  | { readonly status: "empty" }
  | { readonly status: "busy" }
  | { readonly status: "needs-confirmation" }
  | { readonly status: "error"; readonly error: string };

function formatSuccessToast(
  behavior: SendBehavior,
  agentStatus: PluginAgentSnapshot["status"] | null | undefined,
): string {
  if (agentStatus && agentStatus !== "running") {
    return "Sent message";
  }
  switch (behavior) {
    case "steer":
      return "Sent as Steer";
    case "queue":
      return "Queued for next turn";
    case "interrupt":
      return "Interrupted turn and sent";
  }
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return "Failed to send message";
}

/**
 * Sends the current text in an agent's composer using an explicit activeTurnBehavior
 * ("steer", "queue", or "interrupt"), guarding against empty prompts, double-sends,
 * and restoring the draft if delivery fails.
 */
export async function sendComposerPrompt({
  agentId,
  agentStatus,
  behavior,
  composer,
  paseo,
  settings = getCachedSettings(),
  skipInterruptConfirmation = false,
}: SendPromptInput): Promise<SendOutcome> {
  if (isAgentSending(agentId)) {
    return { status: "busy" };
  }

  const rawPrompt = composer?.prompt ?? "";
  if (rawPrompt.trim().length === 0) {
    emitClientEvent({
      type: "toast",
      agentId,
      message: "Type a message in the composer first",
      variant: "info",
    });
    return { status: "empty" };
  }

  if (
    behavior === "interrupt" &&
    !skipInterruptConfirmation &&
    settings.confirmInterrupt &&
    agentStatus === "running"
  ) {
    emitClientEvent({
      type: "confirm-interrupt",
      agentId,
      prompt: rawPrompt,
    });
    return { status: "needs-confirmation" };
  }

  setAgentSending(agentId, true);
  composer?.setPrompt("");

  try {
    await paseo.agents.ref(agentId).send(rawPrompt, {
      activeTurnBehavior: behavior,
    });

    if (settings.showConfirmationToast) {
      emitClientEvent({
        type: "toast",
        agentId,
        message: formatSuccessToast(behavior, agentStatus),
        variant: "success",
      });
    }

    if (settings.keepFocusAfterSend && composer) {
      void composer.focus().catch(() => {
        // Focus may be declined if another dialog took focus; ignore safely.
      });
    }

    return { status: "sent" };
  } catch (error) {
    // Restore the user's draft if they have not already started typing something else.
    if (composer && composer.prompt.length === 0) {
      composer.setPrompt(rawPrompt);
    }
    const message = getErrorMessage(error);
    emitClientEvent({
      type: "toast",
      agentId,
      message,
      variant: "error",
    });
    return { status: "error", error: message };
  } finally {
    setAgentSending(agentId, false);
  }
}

/**
 * Sends explicit text directly (used by /steer, /queue, and /interrupt slash commands).
 */
export async function sendDirectText({
  agentId,
  agentStatus,
  behavior,
  text,
  paseo,
  settings = getCachedSettings(),
}: SendDirectTextInput): Promise<SendOutcome> {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    emitClientEvent({
      type: "toast",
      agentId,
      message: `Add a message after /${behavior}`,
      variant: "info",
    });
    return { status: "empty" };
  }

  if (isAgentSending(agentId)) {
    return { status: "busy" };
  }

  setAgentSending(agentId, true);
  try {
    await paseo.agents.ref(agentId).send(trimmed, {
      activeTurnBehavior: behavior,
    });

    if (settings.showConfirmationToast) {
      emitClientEvent({
        type: "toast",
        agentId,
        message: formatSuccessToast(behavior, agentStatus),
        variant: "success",
      });
    }
    return { status: "sent" };
  } catch (error) {
    const message = getErrorMessage(error);
    emitClientEvent({
      type: "toast",
      agentId,
      message,
      variant: "error",
    });
    return { status: "error", error: message };
  } finally {
    setAgentSending(agentId, false);
  }
}
