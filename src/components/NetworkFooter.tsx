import { useState } from "react";
import { Grid2X2, Heart, Shuffle } from "lucide-react";
import SupportModal, { Modal } from "./SupportModal";
import { hubUrl, launchableApps } from "../lib/registry";
import type { RegistryApp } from "../lib/registry";

export default function NetworkFooter({ apps }: { apps: RegistryApp[] }) {
  const [dialog, setDialog] = useState<"support" | "legal" | null>(null);
  const live = launchableApps(apps).filter((app) => app.status === "live");
  const mirrorUrl = window.location.hostname.endsWith(".0040444.xyz")
    ? "https://quicviz.004044.xyz/"
    : "https://quicviz.0040444.xyz/";
  const close = () => setDialog(null);

  function randomApp() {
    const app = live[Math.floor(Math.random() * live.length)];
    if (app) window.location.assign(app.url);
  }

  return (
    <footer className="network-footer">
      <div className="frame network-footer__inner">
        <a className="network-footer__hub" href={hubUrl}><Grid2X2 size={17} aria-hidden="true" /> More free tools</a>
        <div className="network-footer__actions">
          <button type="button" onClick={randomApp} disabled={!live.length} title={live.length ? undefined : "No other published apps are available yet"}>
            <Shuffle size={16} aria-hidden="true" /> Random app
          </button>
          <button type="button" onClick={() => setDialog("support")}><Heart size={16} aria-hidden="true" /> Support</button>
          <button type="button" onClick={() => setDialog("legal")}>Terms & privacy</button>
          <a href={mirrorUrl}>Mirror: {new URL(mirrorUrl).hostname}</a>
        </div>
      </div>
      {dialog === "support" && <SupportModal onClose={close} />}
      {dialog === "legal" && (
        <Modal title="Terms & privacy" onClose={close}>
          <ul className="legal">
            <li>The tool is provided as-is. Check its results before relying on them.</li>
            <li>Your plan, theme, and sound preferences are stored in this browser.</li>
            <li>JSON backup files are read on your device and can be moved between devices manually.</li>
            <li>Production builds may send basic usage events and a referring domain. Plan contents are never included.</li>
            <li>External support providers handle their own payments and privacy terms.</li>
          </ul>
        </Modal>
      )}
    </footer>
  );
}
