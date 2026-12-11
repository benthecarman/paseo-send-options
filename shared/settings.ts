import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

export const ToolbarStyleSchema = z.enum([
  "dropdown-send",
  "dropdown-with-button",
  "picker-button",
  "hidden",
]);
export type ToolbarStyle = z.infer<typeof ToolbarStyleSchema>;

export const VisibilityModeSchema = z.enum(["always", "running", "draft-or-running"]);
export type VisibilityMode = z.infer<typeof VisibilityModeSchema>;

export const DefaultModeSchema = z.enum(["steer", "queue", "interrupt"]);
export type DefaultMode = z.infer<typeof DefaultModeSchema>;

export const SendOptionsSettingsSchema = z.object({
  toolbarStyle: ToolbarStyleSchema.default("dropdown-send"),
  defaultMode: DefaultModeSchema.default("steer"),
  visibility: VisibilityModeSchema.default("always"),
  showConfirmationToast: z.boolean().default(true),
  keepFocusAfterSend: z.boolean().default(true),
  confirmInterrupt: z.boolean().default(false),
});

export type SendOptionsSettings = z.infer<typeof SendOptionsSettingsSchema>;

export const DEFAULT_SEND_OPTIONS_SETTINGS: SendOptionsSettings =
  SendOptionsSettingsSchema.parse({});

export function migrateSendOptionsSettings(
  values: unknown,
  fromVersion: number,
): unknown {
  if (fromVersion >= 2 || typeof values !== "object" || values === null) {
    return values;
  }
  const prev = values as Record<string, unknown>;
  const prevDisplayMode = prev.displayMode;
  const toolbarStyle: ToolbarStyle =
    prevDisplayMode === "menu" ? "picker-button" : "dropdown-send";

  return {
    toolbarStyle,
    visibility:
      prev.visibility === "running" || prev.visibility === "draft-or-running"
        ? prev.visibility
        : "always",
    showConfirmationToast:
      typeof prev.showConfirmationToast === "boolean"
        ? prev.showConfirmationToast
        : true,
    keepFocusAfterSend:
      typeof prev.keepFocusAfterSend === "boolean"
        ? prev.keepFocusAfterSend
        : true,
    confirmInterrupt:
      typeof prev.confirmInterrupt === "boolean" ? prev.confirmInterrupt : false,
  };
}

export const sendOptionsSettings = defineSettings({
  id: "preferences",
  scope: "host",
  version: 2,
  schema: SendOptionsSettingsSchema,
  migrate: migrateSendOptionsSettings,
});
