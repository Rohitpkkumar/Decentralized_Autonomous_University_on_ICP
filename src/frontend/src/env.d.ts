/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_IC_NETWORK: string;
  readonly VITE_IC_HOST: string;
  readonly VITE_GOVERNANCE_BRIDGE_CANISTER_ID: string;
  readonly VITE_COURSE_REGISTRY_CANISTER_ID: string;
  readonly VITE_ENROLLMENT_CANISTER_ID: string;
  readonly VITE_CERTIFICATION_CANISTER_ID: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
