// src/lib/ic.ts
import { HttpAgent, Actor } from "@dfinity/agent";
import { AuthClient } from "@dfinity/auth-client";
import type { IDL } from "@dfinity/candid";

export type Actors = {
  governance?: any;
  registry?: any;
  enrollment?: any;
  certification?: any;
  identityPrincipal?: string;
};

let authClient: AuthClient | null = null;
let cachedActors: Actors | null = null;

export async function getAuthClient() {
  return await AuthClient.create();
}

const IC_HOST =
  import.meta.env.VITE_IC_HOST ||
  (import.meta.env.VITE_IC_NETWORK === "ic"
    ? "https://ic0.app"
    : "http://127.0.0.1:5173");

async function createAgent() {
  const client = await getAuthClient();
  const identity = client.getIdentity();
  const agent = new HttpAgent({ host: IC_HOST, identity });

  // In local dev we need the root key
  if ((import.meta.env.VITE_IC_NETWORK || "local") === "local") {
    try {
      await agent.fetchRootKey();
    } catch (e) {
      // Not fatal in production, helpful in dev
      console.warn("fetchRootKey failed (is dfx running?):", e);
    }
  }
  return agent;
}

/**
 * getActors - create actors for the provided idl factories.
 * Pass only factories you need (partial). This is defensive.
 */
export async function getActors(
  idls: Partial<{
    governance: ({ IDL }: any) => IDL.ServiceClass;
    registry: ({ IDL }: any) => IDL.ServiceClass;
    enrollment: ({ IDL }: any) => IDL.ServiceClass;
    certification: ({ IDL }: any) => IDL.ServiceClass;
  }>
): Promise<Actors> {
  if (cachedActors) return cachedActors;
  const agent = await createAgent();

  const governanceId = import.meta.env.VITE_GOVERNANCE_BRIDGE_CANISTER_ID;
  const registryId = import.meta.env.VITE_COURSE_REGISTRY_CANISTER_ID;
  const enrollmentId = import.meta.env.VITE_ENROLLMENT_CANISTER_ID;
  const certificationId = import.meta.env.VITE_CERTIFICATION_CANISTER_ID;

  const actors: Actors = {};

  try {
    if (idls.governance && governanceId) {
      actors.governance = Actor.createActor(idls.governance as any, {
        agent,
        canisterId: governanceId,
      });
    }
    if (idls.registry && registryId) {
      actors.registry = Actor.createActor(idls.registry as any, {
        agent,
        canisterId: registryId,
      });
    }
    if (idls.enrollment && enrollmentId) {
      actors.enrollment = Actor.createActor(idls.enrollment as any, {
        agent,
        canisterId: enrollmentId,
      });
    }
    if (idls.certification && certificationId) {
      actors.certification = Actor.createActor(idls.certification as any, {
        agent,
        canisterId: certificationId,
      });
    }
  } catch (err) {
    console.error("Failed creating actor(s):", err);
    // don't throw — return partial actors for better debugging
  }

  const client = await getAuthClient();
  actors.identityPrincipal = client.getIdentity().toString();

  cachedActors = actors;
  return actors;
}

export async function login(): Promise<string | undefined> {
  const client = await getAuthClient();
  return new Promise((resolve, reject) => {
    client.login({
      identityProvider:
        import.meta.env.VITE_IC_NETWORK === "ic"
          ? "https://identity.ic0.app"
          : "http://127.0.0.1:4943?canisterId=rdmx6-jaaaa-aaaaa-aaadq-cai",
      onSuccess: async () => {
        const id = client.getIdentity().getPrincipal().toString();
        resolve(id);
      },
      onError: (err) => reject(err),
    });
  });
}

export async function logout() {
  const client = await getAuthClient();
  await client.logout();
  cachedActors = null;
}

export async function ensureLoggedIn(): Promise<string | undefined> {
  const client = await getAuthClient();
  if (await client.isAuthenticated()) {
    return client.getIdentity().getPrincipal().toString();
  }
}