import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

export const SendOptionsSettingsSchema = z.object({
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
  if (fromVersion >= 3 || typeof values !== "object" || values === null) {
    return values;
  }
  const prev = values as Record<string, unknown>;
  return {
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
  version: 3,
  schema: SendOptionsSettingsSchema,
  migrate: migrateSendOptionsSettings,
});
