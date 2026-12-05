export const themes = {
  "paper-light": "Paper Light",
  "terminal-dark": "Terminal Dark",
  "tactile-pop": "Tactile Pop",
  "editorial-warm": "Editorial Warm",
  "midnight-indigo": "Midnight Indigo",
} as const;

export type Theme = keyof typeof themes;

export const APP_CONFIG = {
  APP_ID: "32",
  APP_SLUG: "quicviz",
  APP_NAME: "TCP vs. QUIC Latency Visualizer",
  APP_SHORT_NAME: "QUIC Viz",
  APP_TAGLINE: "Compare modeled TCP plus TLS and QUIC handshake timing and stream delivery.",
  CATEGORY: "dev",
  DEFAULT_THEME: "terminal-dark" as Theme,
};
