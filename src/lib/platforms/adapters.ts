import "server-only";
import type { CodingPlatform } from "@/generated/prisma/client";

export type AdapterOutcome = { available: false; errorCode: "AUTHORIZED_ACCESS_NOT_CONFIGURED"; message: string; availableFields: string[] };

// Makes no outbound requests. Provider adapters can be enabled after authorized access is configured.
const unavailable = async (): Promise<AdapterOutcome> => ({
  available: false,
  errorCode: "AUTHORIZED_ACCESS_NOT_CONFIGURED",
  message: "No authorized activity access is configured for this platform. No data was fetched.",
  availableFields: [],
});

const adapters: Record<CodingPlatform, () => Promise<AdapterOutcome>> = {
  LEETCODE: unavailable,
  CODECHEF: unavailable,
  HACKERRANK: unavailable,
  GEEKSFORGEEKS: unavailable,
};

export function syncPlatform(platform: CodingPlatform): Promise<AdapterOutcome> {
  return adapters[platform]();
}
