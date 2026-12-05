import type { CapacitorConfig } from "@capacitor/cli";
import { APP_CONFIG } from "./src/lib/appConfig";

const config: CapacitorConfig = {
  appId: "xyz.004044.quicviz",
  appName: APP_CONFIG.APP_SHORT_NAME,
  webDir: "dist",
};

export default config;
