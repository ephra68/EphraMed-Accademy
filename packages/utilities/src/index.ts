import type { HealthResponse } from "@ephramed/shared-types";

export function createHealthResponse(service: string): HealthResponse {
  return {
    service,
    status: "ok",
    timestamp: new Date().toISOString()
  };
}

export function readPort(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}
