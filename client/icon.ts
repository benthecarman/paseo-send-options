import type { PluginSvgIcon } from "@getpaseo/plugin/client";

/**
 * Brand mark for Send Options: a clean send chevron with three branching route lines
 * representing Steer, Queue, and Interrupt. Uses currentColor so Paseo adapts it to any theme.
 */
export const SEND_OPTIONS_ICON: PluginSvgIcon = {
  svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12L11 7l2.5 5L11 17l10-5z"/><path d="M3 7h4.5c1.5 0 2.5.8 3 2"/><path d="M3 12h7.5"/><path d="M3 17h4.5c1.5 0 2.5-.8 3-2"/></svg>`,
};
