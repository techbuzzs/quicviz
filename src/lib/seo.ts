import { APP_CONFIG } from "./appConfig";
import { currentApp, httpsUrl, loadRegistry } from "./registry";

function setCanonical(url: string) {
  document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.setAttribute("href", url);
  document.querySelector<HTMLMetaElement>('meta[property="og:url"]')?.setAttribute("content", url);
}

export function initializeSeo() {
  document.title = APP_CONFIG.APP_NAME;
  document.querySelector('meta[name="description"]')?.setAttribute("content", APP_CONFIG.APP_TAGLINE);
  document.querySelector('meta[property="og:title"]')?.setAttribute("content", APP_CONFIG.APP_NAME);
  document.querySelector('meta[property="og:description"]')?.setAttribute("content", APP_CONFIG.APP_TAGLINE);
  setCanonical(window.location.href);

  return loadRegistry().then((apps) => {
    const primary = httpsUrl(currentApp(apps)?.primaryUrl);
    if (primary) setCanonical(primary);
    return apps;
  });
}
