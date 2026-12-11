import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { findSvgIconProblem } from "@getpaseo/plugin";
import type { PluginComposer, PluginPaseoApi } from "@getpaseo/plugin/client";
import {
  getSelectedBehavior,
  registerMountedAgentComposer,
  resolveAgentIdForComposer,
  setSelectedBehavior,
  unregisterMountedAgentComposer,
} from "../client/composer-registry";
import {
  subscribeClientEvents,
  type SendOptionsClientEvent,
} from "../client/events";
import { SEND_OPTIONS_ICON } from "../client/icon";
import { sendComposerPrompt, sendDirectText } from "../client/send-controller";
import { SEND_BEHAVIORS } from "../shared/behaviors";
import {
  DEFAULT_SEND_OPTIONS_SETTINGS,
  migrateSendOptionsSettings,
  SendOptionsSettingsSchema,
} from "../shared/settings";

function createFakeComposer(
  initialPrompt: string,
  context: PluginComposer["context"] = "agent",
): PluginComposer & {
  focusedCount: number;
} {
  let prompt = initialPrompt;
  let focusedCount = 0;

  return {
    context,
    get prompt() {
      return prompt;
    },
    get focusedCount() {
      return focusedCount;
    },
    attachments: [],
    agent: {
      provider: "claude",
      model: null,
      mode: null,
      thinking: null,
      options: {},
      metadata: {},
    },
    setPrompt(next: string) {
      prompt = next;
    },
    insertText(text: string) {
      prompt += text;
    },
    async focus() {
      focusedCount += 1;
    },
    addAttachment() {},
    removeAttachment() {},
    async setProvider() {},
    async setModel() {},
    async setMode() {},
    async setThinking() {},
    async setOptions() {},
    async setMetadata() {},
  };
}

function createFakePaseo(
  sendImpl: (
    agentId: string,
    text: string,
    options?: { activeTurnBehavior?: "steer" | "queue" | "interrupt" },
  ) => Promise<void>,
): PluginPaseoApi {
  return {
    agents: {
      ref(agentId: string) {
        return {
          send(text: string, options?: { activeTurnBehavior?: "steer" | "queue" | "interrupt" }) {
            return sendImpl(agentId, text, options);
          },
        };
      },
    },
  } as unknown as PluginPaseoApi;
}

describe("paseo-send-options", () => {
  it("provides a valid Paseo SVG icon", () => {
    const problem = findSvgIconProblem(SEND_OPTIONS_ICON.svg);
    assert.equal(problem, null);
  });

  it("includes a valid manifest and PNG logo asset", () => {
    const manifest = JSON.parse(
      readFileSync(new URL("../paseo-plugin.json", import.meta.url), "utf8"),
    ) as {
      id: string;
      name: string;
      description: string;
      icon: string;
      requirements: { paseo: string };
    };
    assert.equal(manifest.id, "paseo-send-options");
    assert.equal(manifest.name, "Send Options");
    assert.ok(manifest.description.length > 0);
    assert.equal(manifest.icon, "assets/icon.png");
    assert.equal(manifest.requirements.paseo, ">=0.21.0");

    const pngBytes = readFileSync(new URL("../assets/icon.png", import.meta.url));
    assert.deepEqual(
      Array.from(pngBytes.subarray(0, 8)),
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    );
  });

  it("parses default settings, validates enums, and migrates v1 settings cleanly", () => {
    const parsed = SendOptionsSettingsSchema.parse({});
    assert.deepEqual(parsed, DEFAULT_SEND_OPTIONS_SETTINGS);
    assert.equal(parsed.toolbarStyle, "dropdown-send");
    assert.equal(parsed.visibility, "always");
    assert.equal(parsed.confirmInterrupt, false);
    assert.throws(() =>
      SendOptionsSettingsSchema.parse({ toolbarStyle: "invalid" }),
    );

    const migratedMenu = SendOptionsSettingsSchema.parse(
      migrateSendOptionsSettings(
        {
          displayMode: "menu",
          visibility: "running",
          confirmInterrupt: true,
        },
        1,
      ),
    );
    assert.equal(migratedMenu.toolbarStyle, "picker-button");
    assert.equal(migratedMenu.visibility, "running");
    assert.equal(migratedMenu.confirmInterrupt, true);

    const migratedAuto = SendOptionsSettingsSchema.parse(
      migrateSendOptionsSettings({ displayMode: "auto" }, 1),
    );
    assert.equal(migratedAuto.toolbarStyle, "dropdown-send");
  });

  it("resolves agentId for mounted composers and tracks per-agent selected behavior", () => {
    const composerA = createFakeComposer("Draft A");
    const composerB = createFakeComposer("Draft B");
    const draftComposer = createFakeComposer("New agent", "draft");

    registerMountedAgentComposer("agent-a", composerA);
    registerMountedAgentComposer("agent-b", composerB);

    try {
      assert.equal(resolveAgentIdForComposer(composerA), "agent-a");
      assert.equal(resolveAgentIdForComposer(composerB), "agent-b");
      assert.equal(resolveAgentIdForComposer(draftComposer), null);

      assert.equal(getSelectedBehavior("agent-a"), "queue");
      setSelectedBehavior("agent-a", "interrupt");
      assert.equal(getSelectedBehavior("agent-a"), "interrupt");
      assert.equal(getSelectedBehavior("agent-b"), "queue");
    } finally {
      unregisterMountedAgentComposer("agent-a");
      unregisterMountedAgentComposer("agent-b");
    }
  });

  it("defines unique action IDs, slash commands, and default combos for all 3 behaviors", () => {
    const ids = new Set(SEND_BEHAVIORS.map((b) => b.id));
    const combos = new Set(SEND_BEHAVIORS.map((b) => b.defaultCombo));
    assert.deepEqual(ids, new Set(["steer", "queue", "interrupt"]));
    assert.equal(combos.size, 3);
  });

  it("sends composer prompt with explicit activeTurnBehavior, clears prompt, and restores focus", async () => {
    const calls: Array<{
      agentId: string;
      text: string;
      behavior: string | undefined;
    }> = [];
    const events: SendOptionsClientEvent[] = [];
    const unsubscribe = subscribeClientEvents((event) => events.push(event));

    try {
      const composer = createFakeComposer("Run the test suite after this");
      const paseo = createFakePaseo(async (agentId, text, options) => {
        calls.push({ agentId, text, behavior: options?.activeTurnBehavior });
      });

      const outcome = await sendComposerPrompt({
        agentId: "agent-1",
        agentStatus: "running",
        behavior: "queue",
        composer,
        paseo,
        settings: DEFAULT_SEND_OPTIONS_SETTINGS,
      });

      assert.equal(outcome.status, "sent");
      assert.equal(composer.prompt, "");
      assert.equal(composer.focusedCount, 1);
      assert.deepEqual(calls, [
        {
          agentId: "agent-1",
          text: "Run the test suite after this",
          behavior: "queue",
        },
      ]);
      assert.equal(events.length, 1);
      assert.deepEqual(events[0], {
        type: "toast",
        agentId: "agent-1",
        message: "Queued for next turn",
        variant: "success",
      });
    } finally {
      unsubscribe();
    }
  });

  it("does not send empty composer prompts", async () => {
    let called = false;
    const composer = createFakeComposer("   \n ");
    const paseo = createFakePaseo(async () => {
      called = true;
    });

    const outcome = await sendComposerPrompt({
      agentId: "agent-empty",
      agentStatus: "running",
      behavior: "steer",
      composer,
      paseo,
    });

    assert.equal(outcome.status, "empty");
    assert.equal(called, false);
  });

  it("restores the prompt when delivery fails", async () => {
    const composer = createFakeComposer("Keep this draft safe");
    const paseo = createFakePaseo(async () => {
      throw new Error("Host offline");
    });

    const outcome = await sendComposerPrompt({
      agentId: "agent-fail",
      agentStatus: "running",
      behavior: "interrupt",
      composer,
      paseo,
    });

    assert.deepEqual(outcome, { status: "error", error: "Host offline" });
    assert.equal(composer.prompt, "Keep this draft safe");
  });

  it("requests confirmation before interrupting a running turn when enabled", async () => {
    const events: SendOptionsClientEvent[] = [];
    const unsubscribe = subscribeClientEvents((event) => events.push(event));
    let called = false;

    try {
      const composer = createFakeComposer("Stop and check the build");
      const paseo = createFakePaseo(async () => {
        called = true;
      });

      const outcome = await sendComposerPrompt({
        agentId: "agent-confirm",
        agentStatus: "running",
        behavior: "interrupt",
        composer,
        paseo,
        settings: {
          ...DEFAULT_SEND_OPTIONS_SETTINGS,
          confirmInterrupt: true,
        },
      });

      assert.equal(outcome.status, "needs-confirmation");
      assert.equal(called, false);
      assert.equal(composer.prompt, "Stop and check the build");
      assert.deepEqual(events, [
        {
          type: "confirm-interrupt",
          agentId: "agent-confirm",
          prompt: "Stop and check the build",
        },
      ]);

      // Idle agent should send immediately without asking for confirmation.
      const idleOutcome = await sendComposerPrompt({
        agentId: "agent-confirm",
        agentStatus: "idle",
        behavior: "interrupt",
        composer,
        paseo,
        settings: {
          ...DEFAULT_SEND_OPTIONS_SETTINGS,
          confirmInterrupt: true,
        },
      });
      assert.equal(idleOutcome.status, "sent");
      assert.equal(called, true);
    } finally {
      unsubscribe();
    }
  });

  it("sends slash command text directly via sendDirectText", async () => {
    const calls: Array<{ text: string; behavior: string | undefined }> = [];
    const paseo = createFakePaseo(async (_agentId, text, options) => {
      calls.push({ text, behavior: options?.activeTurnBehavior });
    });

    const emptyOutcome = await sendDirectText({
      agentId: "agent-slash",
      agentStatus: "running",
      behavior: "queue",
      text: "   ",
      paseo,
    });
    assert.equal(emptyOutcome.status, "empty");

    const sentOutcome = await sendDirectText({
      agentId: "agent-slash",
      agentStatus: "running",
      behavior: "interrupt",
      text: "  Fix the lint failure first  ",
      paseo,
    });
    assert.equal(sentOutcome.status, "sent");
    assert.deepEqual(calls, [
      { text: "Fix the lint failure first", behavior: "interrupt" },
    ]);
  });
});
