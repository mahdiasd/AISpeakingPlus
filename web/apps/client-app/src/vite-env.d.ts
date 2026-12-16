/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DISTRIBUTION_CHANNEL?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_APP_VERSION_CODE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
