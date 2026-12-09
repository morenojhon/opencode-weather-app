import { DEFAULT_TIMEOUT_MS } from "../utils/constants.ts";

export interface ApiOptions {
  fetch?: typeof fetch;
  timeoutMs?: number;
}

export async function requestJson(url: string, options: ApiOptions): Promise<unknown> {
  const fetcher = options.fetch ?? fetch;
  let response: Response;
  try {
    response = await fetcher(url, { signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS) });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Error("El servicio del clima tardó demasiado en responder.");
    }
    throw new Error("No se pudo conectar con el servicio del clima.");
  }
  if (!response.ok) {
    throw new Error(`El servicio del clima respondió con estado ${response.status}.`);
  }
  return response.json();
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
