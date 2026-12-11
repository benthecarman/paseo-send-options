import type { PluginComposer } from "@getpaseo/plugin/client";
import type { SendBehavior } from "../shared/behaviors";

interface MountedAgentComposer {
  readonly agentId: string;
  readonly composer: PluginComposer | null;
}

type RegistryListener = () => void;

const mountedAgents = new Map<string, MountedAgentComposer>();
const selectedBehaviorByAgent = new Map<string, SendBehavior>();
const listeners = new Set<RegistryListener>();

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function registerMountedAgentComposer(
  agentId: string,
  composer: PluginComposer | null,
): void {
  const existing = mountedAgents.get(agentId);
  if (existing && existing.composer === composer) return;
  mountedAgents.set(agentId, { agentId, composer });
  notify();
}

export function unregisterMountedAgentComposer(agentId: string): void {
  if (!mountedAgents.delete(agentId)) return;
  notify();
}

export function subscribeComposerRegistry(listener: RegistryListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Resolves the agentId owning a composer item's `useComposer()` instance.
 * Matches by exact PluginComposer reference first, then falls back to unique
 * prompt/agent config matching or the single mounted visible agent tab.
 */
export function resolveAgentIdForComposer(
  composer: PluginComposer,
  focusedComposer?: PluginComposer | null,
): string | null {
  if (composer.context !== "agent") return null;

  // 1. Exact object identity match (Paseo resolves useComposers({ agentId }) to the same composer).
  for (const entry of mountedAgents.values()) {
    if (entry.composer === composer) {
      return entry.agentId;
    }
  }

  // 2. If only one agent tab is mounted, use it directly.
  if (mountedAgents.size === 1) {
    const only = mountedAgents.values().next().value;
    return only ? only.agentId : null;
  }

  // 3. Match by prompt + provider/model/mode signature among mounted agents.
  const candidates: string[] = [];
  for (const entry of mountedAgents.values()) {
    const c = entry.composer;
    if (!c) continue;
    if (
      c.prompt === composer.prompt &&
      c.agent.provider === composer.agent.provider &&
      c.agent.model === composer.agent.model &&
      c.agent.mode === composer.agent.mode
    ) {
      candidates.push(entry.agentId);
    }
  }
  if (candidates.length === 1) {
    return candidates[0];
  }

  // 4. If focused composer matches one of our mounted agents, use that.
  if (focusedComposer) {
    for (const entry of mountedAgents.values()) {
      if (entry.composer === focusedComposer) {
        return entry.agentId;
      }
    }
  }

  return candidates[0] ?? null;
}

export function getSelectedBehavior(
  agentId: string,
  fallback: SendBehavior = "steer",
): SendBehavior {
  return selectedBehaviorByAgent.get(agentId) ?? fallback;
}

export function setSelectedBehavior(agentId: string, behavior: SendBehavior): void {
  if (selectedBehaviorByAgent.get(agentId) === behavior) return;
  selectedBehaviorByAgent.set(agentId, behavior);
  notify();
}
