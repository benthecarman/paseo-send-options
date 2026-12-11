import type { ToastVariant } from "@getpaseo/plugin/client/ui";
import {
  DEFAULT_SEND_OPTIONS_SETTINGS,
  type SendOptionsSettings,
} from "../shared/settings";

export type SendOptionsClientEvent =
  | {
      readonly type: "open-picker";
      readonly agentId: string;
    }
  | {
      readonly type: "confirm-interrupt";
      readonly agentId: string;
      readonly prompt: string;
    }
  | {
      readonly type: "toast";
      readonly agentId: string;
      readonly message: string;
      readonly variant: ToastVariant;
    };

type EventListener = (event: SendOptionsClientEvent) => void;
type InFlightListener = () => void;

const eventListeners = new Set<EventListener>();
const inFlightAgents = new Set<string>();
const inFlightListeners = new Set<InFlightListener>();

let cachedSettings: SendOptionsSettings = DEFAULT_SEND_OPTIONS_SETTINGS;

export function emitClientEvent(event: SendOptionsClientEvent): void {
  for (const listener of eventListeners) {
    listener(event);
  }
}

export function subscribeClientEvents(listener: EventListener): () => void {
  eventListeners.add(listener);
  return () => {
    eventListeners.delete(listener);
  };
}

export function updateCachedSettings(next: SendOptionsSettings): void {
  cachedSettings = next;
}

export function getCachedSettings(): SendOptionsSettings {
  return cachedSettings;
}

export function isAgentSending(agentId: string): boolean {
  return inFlightAgents.has(agentId);
}

export function setAgentSending(agentId: string, sending: boolean): void {
  if (sending) {
    if (inFlightAgents.has(agentId)) return;
    inFlightAgents.add(agentId);
  } else {
    if (!inFlightAgents.has(agentId)) return;
    inFlightAgents.delete(agentId);
  }
  for (const listener of inFlightListeners) {
    listener();
  }
}

export function subscribeAgentSending(listener: InFlightListener): () => void {
  inFlightListeners.add(listener);
  return () => {
    inFlightListeners.delete(listener);
  };
}
