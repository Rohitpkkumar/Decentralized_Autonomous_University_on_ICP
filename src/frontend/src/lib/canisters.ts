export const NETWORK = (import.meta.env.VITE_IC_NETWORK || "local") as
  | "local"
  | "ic";

const envId = (k: string) => import.meta.env[k as any] as string | undefined;

export const CANISTER_IDS = {
  governance_bridge: envId("VITE_GOVERNANCE_BRIDGE_CANISTER_ID") || "",
  course_registry: envId("VITE_COURSE_REGISTRY_CANISTER_ID") || "",
  enrollment: envId("VITE_ENROLLMENT_CANISTER_ID") || "",
  certification: envId("VITE_CERTIFICATION_CANISTER_ID") || "",
};

export const IC_HOST = (import.meta.env.VITE_IC_HOST ||
  (NETWORK === "local"
    ? "http://127.0.0.1:4943"
    : "https://icp-api.io")) as string;
