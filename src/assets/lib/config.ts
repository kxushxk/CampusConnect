/**
 * Public app configuration.
 *
 * These values come from VITE_ environment variables (see vite.config.ts).
 * Only put PUBLIC, non-sensitive values here — anything in `import.meta.env`
 * is bundled into the client and visible to users.
 *
 * For secrets (API keys, tokens), enable Lovable Cloud and use its secrets manager.
 */

export const config = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL as string,
  appName: import.meta.env.VITE_APP_NAME as string,
} as const;
