import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { APP_CONFIG } from "./lib/appConfig";
import { createStorage } from "./lib/storage";
import { trackEvent } from "./lib/track";

export function useBackup<T>(validate: (value: unknown) => value is T, initial: () => T, beforeReplace?: () => void) {
  const store = createStorage(APP_CONFIG.APP_SLUG + ":workspace:v1", validate);
  const [value, setValue] = useState(() => store.read() ?? initial());
  const [notice, setNotice] = useState("");
  const file = useRef<HTMLInputElement>(null);
  function save(next: T) {
    setValue(next);
    if (!store.write(next)) setNotice("Storage unavailable. Export JSON to save this session.");
  }
  const controls = <section className="ui-card tool-panel backup" aria-label="Settings and data">
    <div className="tool-actions">
      <button type="button" className="button-outline" onClick={() => store.exportJson(value, APP_CONFIG.APP_SLUG + ".json")}>Export JSON</button>
      <button type="button" className="button-outline" onClick={() => file.current?.click()}>Import JSON</button>
      <button type="button" className="button-outline" onClick={() => {
        beforeReplace?.();
        setValue(initial());
        setNotice(store.reset() ? "Local data reset." : "Data reset for this session.");
      }}>Reset</button>
      <input type="file" ref={file} hidden accept=".json,application/json" onChange={async (event) => {
        const input = event.currentTarget;
        const selected = input.files?.[0];
        input.value = "";
        if (!selected) return;
        try {
          const imported = await store.importJson(selected);
          beforeReplace?.();
          setNotice("JSON imported.");
          save(imported);
        }
        catch (error) { setNotice(error instanceof Error ? error.message : "Import failed."); }
      }} />
    </div>
    {notice && <p role="status">{notice}</p>}
  </section>;
  return {value, save, controls, setNotice};
}

export async function shareText(text: string) {
  await navigator.clipboard.writeText(text);
  trackEvent("share");
}

export function DownloadCanvas({draw, label, share, report}: {
  draw: (canvas: HTMLCanvasElement) => void; label: string; share?: boolean; report: (message: string) => void;
}) {
  return <button type="button" className="button-outline" onClick={async () => {
    try {
      const canvas = document.createElement("canvas");
      draw(canvas);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("PNG unavailable");
      const file = new File([blob], APP_CONFIG.APP_SLUG + ".png", {type:"image/png"});
      if (share && navigator.canShare?.({files:[file]})) await navigator.share({files:[file],title:APP_CONFIG.APP_NAME});
      else if (share && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        try { await navigator.clipboard.write([new ClipboardItem({"image/png":blob})]); }
        catch { download(blob, file.name); }
      } else download(blob, file.name);
      trackEvent(share ? "share" : "activate");
      report(share ? "Snapshot prepared." : "PNG downloaded.");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) report("Couldn’t export the PNG.");
    }
  }}>{label}</button>;
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Result({label, children}: {label:string; children:ReactNode}) {
  return <div className="tool-result"><span>{label}</span><strong>{children}</strong></div>;
}
