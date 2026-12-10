/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_EXCLUDE_MASTER?: string;
  readonly VITE_DEV_PORT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
