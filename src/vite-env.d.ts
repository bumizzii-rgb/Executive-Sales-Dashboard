/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  /** Google Apps Script Web App deployment URL — the only data source the googleSheets service layer is allowed to call. Unset in dev falls back to mock data (see services/googleSheets/appsScriptClient.ts). */
  readonly VITE_APPS_SCRIPT_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
