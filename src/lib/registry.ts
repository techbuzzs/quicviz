import { APP_CONFIG } from "./appConfig";

export const hubUrl = "https://0040444.xyz";
const cacheKey = "004044:registry:v1";
const cacheAge = 5 * 60 * 1000;

type Status = "incubating" | "live" | "sunset" | "dead";

export interface RegistryApp {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  category: string;
  status: Status;
  primaryUrl: string;
  related: string[];
  blogSlug?: string;
}

function isRegistryApp(value: unknown): value is RegistryApp {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === "string" && typeof row.slug === "string" && typeof row.name === "string" &&
    typeof row.tagline === "string" && typeof row.category === "string" && typeof row.primaryUrl === "string" &&
    (row.status === "incubating" || row.status === "live" || row.status === "sunset" || row.status === "dead") &&
    Array.isArray(row.related) && row.related.every((id: unknown) => typeof id === "string") &&
    (row.blogSlug === undefined || typeof row.blogSlug === "string");
}

export function httpsUrl(value: string | undefined) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch {
    return;
  }
}

function cachedRegistry(): RegistryApp[] | undefined {
  try {
    const entry = JSON.parse(sessionStorage.getItem(cacheKey) ?? "null");
    if (entry && typeof entry.time === "number" && Date.now() - entry.time < cacheAge &&
        Array.isArray(entry.apps) && entry.apps.every(isRegistryApp)) return entry.apps;
  } catch {
    return;
  }
}

let pending: Promise<RegistryApp[]> | undefined;

export function loadRegistry(): Promise<RegistryApp[]> {
  const cached = cachedRegistry();
  if (cached) return Promise.resolve(cached);
  pending ??= fetch(hubUrl + "/registry.json", { signal: AbortSignal.timeout(6000) })
    .then(async (response) => {
      if (!response.ok) throw new Error("Registry unavailable");
      const result: { apps?: unknown } = await response.json();
      if (!Array.isArray(result.apps)) throw new Error("Invalid registry");
      const apps = result.apps.filter(isRegistryApp);
      try {
        sessionStorage.setItem(cacheKey, JSON.stringify({ time: Date.now(), apps }));
      } catch {
        // The registry still works for this screen when storage is restricted.
      }
      return apps;
    })
    .finally(() => {
      pending = undefined;
    });
  return pending;
}

export function currentApp(apps: RegistryApp[]) {
  return apps.find((app) => app.slug === APP_CONFIG.APP_SLUG || app.id === APP_CONFIG.APP_ID);
}

export function launchableApps(apps: RegistryApp[]) {
  return apps.flatMap((app) => {
    if (app.slug === APP_CONFIG.APP_SLUG || app.id === APP_CONFIG.APP_ID) return [];
    if (app.status !== "live" && app.status !== "sunset") return [];
    const url = httpsUrl(app.primaryUrl);
    return url ? [{ ...app, url }] : [];
  });
}

export function relatedApps(apps: RegistryApp[]) {
  const current = currentApp(apps);
  const candidates = launchableApps(apps);
  if (!current) return candidates.slice(0, 4);

  const priority = new Map(current.related.map((id, index) => [id, index]));
  const rank = (app: RegistryApp) => priority.get(app.id) ??
    (app.category === current.category ? priority.size : priority.size + 1);
  return candidates.sort((first, second) => rank(first) - rank(second)).slice(0, 4);
}
