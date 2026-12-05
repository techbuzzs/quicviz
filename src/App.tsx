import { useEffect, useState } from "react";
import AppShell from "./components/AppShell";
import NetworkFooter from "./components/NetworkFooter";
import RelatedToolsBar from "./components/RelatedToolsBar";
import { APP_CONFIG } from "./lib/appConfig";
import type { RegistryApp } from "./lib/registry";
import { initializeSeo } from "./lib/seo";
import { installTracking } from "./lib/track";
import Tool from "./Tool";
import "./styles/tool.css";

export default function App() {
  const [apps, setApps] = useState<RegistryApp[]>([]);
  useEffect(() => {
    let active = true;
    const cleanup = installTracking();
    void initializeSeo().then((entries) => { if (active) setApps(entries); }).catch(() => {});
    return () => { active = false; cleanup(); };
  }, []);
  return <AppShell footer={<NetworkFooter apps={apps} />}>
    <header className="tool-heading"><h1>{APP_CONFIG.APP_NAME}</h1><p>{APP_CONFIG.APP_TAGLINE}</p></header>
    <Tool />
    <RelatedToolsBar apps={apps} />
  </AppShell>;
}
