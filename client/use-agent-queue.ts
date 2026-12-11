import type { PaseoAgentQueueItem } from "@getpaseo/client";
import { usePaseo } from "@getpaseo/plugin/client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { isAgentSending, subscribeAgentSending } from "./events";

export interface AgentQueueHookState {
  readonly held: boolean;
  readonly items: readonly PaseoAgentQueueItem[];
  readonly supported: boolean;
}

const EMPTY_QUEUE: AgentQueueHookState = {
  held: false,
  items: [],
  supported: true,
};

/**
 * Subscribes to the live daemon message queue for an agent.
 * Degrades cleanly if the host does not support agent queues.
 */
export function useAgentQueue(agentId: string): AgentQueueHookState {
  const paseo = usePaseo();
  const [state, setState] = useState<AgentQueueHookState>(EMPTY_QUEUE);

  useEffect(() => {
    let active = true;
    setState(EMPTY_QUEUE);

    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = paseo.agents.ref(agentId).queue.subscribe(
        (next) => {
          if (!active) return;
          setState({
            held: next.held,
            items: next.items,
            supported: true,
          });
        },
        {
          onError: () => {
            if (!active) return;
            setState({ held: false, items: [], supported: false });
          },
        },
      );
    } catch {
      setState({ held: false, items: [], supported: false });
    }

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [agentId, paseo]);

  return state;
}

export function useAgentSending(agentId: string): boolean {
  return useSyncExternalStore(
    subscribeAgentSending,
    () => isAgentSending(agentId),
    () => false,
  );
}
