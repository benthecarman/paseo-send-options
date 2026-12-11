import type { PluginServerContext } from "@getpaseo/plugin/server";
import { sendOptionsSettings } from "./shared/settings";

export default function contribute(server: PluginServerContext) {
  server.registerSettings(sendOptionsSettings);
  return () => {};
}
