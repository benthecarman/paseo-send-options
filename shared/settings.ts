import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

export const DisplayModeSchema = z.enum(["auto", "buttons", "both", "menu"]);
export type DisplayMode = z.infer<typeof DisplayModeSchema>;

export const VisibilityModeSchema = z.enum(["always", "running", "draft-or-running"]);
export type VisibilityMode = z.infer<typeof VisibilityModeSchema>;

export const SendOptionsSettingsSchema = z.object({
  displayMode: DisplayModeSchema.default("auto"),
  visibility: VisibilityModeSchema.default("always"),
  showSteerPill: z.boolean().default(true),
  showQueuePill: z.boolean().default(true),
  showInterruptPill: z.boolean().default(true),
  showConfirmationToast: z.boolean().default(true),
  keepFocusAfterSend: z.boolean().default(true),
  confirmInterrupt: z.boolean().default(false),
});

export type SendOptionsSettings = z.infer<typeof SendOptionsSettingsSchema>;

export const DEFAULT_SEND_OPTIONS_SETTINGS: SendOptionsSettings =
  SendOptionsSettingsSchema.parse({});

export const sendOptionsSettings = defineSettings({
  id: "preferences",
  scope: "host",
  version: 1,
  schema: SendOptionsSettingsSchema,
});
