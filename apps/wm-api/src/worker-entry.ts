import { createWmApp } from "./app.js";
import type { WmRuntimeEnv } from "./auth/middleware.js";

export function createApp(runtime: WmRuntimeEnv) {
  return createWmApp(() => runtime);
}
