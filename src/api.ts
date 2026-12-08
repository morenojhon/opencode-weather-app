import type { City, Unit, Weather } from "./types.ts";

const GEOCODING_ENDPOINT = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_ENDPOINT = "https://api.open-meteo.com/v1/forecast";
const DEFAULT_TIMEOUT_MS = 10_000;

export interface ApiOptions {
  fetch?: typeof fetch;
  timeoutMs?: number;
}

export function geocodingUrl(name: string): string {
  const url = new URL(GEOCODING_ENDPOINT);
  url.searchParams.set("name", name);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "es");
  url.searchParams.set("format", "json");
  return url.toString();
}

export function forecastUrl(city: City, unit: Unit): string {
  const url = new URL(FORECAST_ENDPOINT);
  url.searchParams.set("latitude", String(city.latitude));
  url.searchParams.set("longitude", String(city.longitude));
  url.searchParams.set("current", "temperature_2m");
  if (unit === "f") {
    url.searchParams.set("temperature_unit", "fahrenheit");
  }
  return url.toString();
}

export async function geocodeCity(name: string, options: ApiOptions = {}): Promise<City> {
  const data = await requestJson(geocodingUrl(name), options);
  const results = isRecord(data) ? data.results : undefined;
  const firstResult = Array.isArray(results) ? results[0] : undefined;
  const city = normalizeGeocodingResult(firstResult);
  if (!city) {
    throw new Error(`No se encontró la ciudad "${name}".`);
  }
  return city;
}

export async function getCurrentTemperature(
  city: City,
  unit: Unit,
  options: ApiOptions = {},
): Promise<Weather> {
  const data = await requestJson(forecastUrl(city, unit), options);
  const current = isRecord(data) ? data.current : undefined;
  const temperature = isRecord(current) ? current.temperature_2m : undefined;
  if (typeof temperature !== "number") {
    throw new Error(`La respuesta del clima para ${city.name} no incluye la temperatura.`);
  }
  return { temperature };
}

async function requestJson(url: string, options: ApiOptions): Promise<unknown> {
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

function normalizeGeocodingResult(value: unknown): City | null {
  if (!isRecord(value)) {
    return null;
  }
  if (typeof value.name !== "string" || value.name.trim() === "") {
    return null;
  }
  if (typeof value.latitude !== "number" || typeof value.longitude !== "number") {
    return null;
  }
  const city: City = {
    name: value.name,
    latitude: value.latitude,
    longitude: value.longitude,
  };
  if (typeof value.country === "string" && value.country.trim() !== "") {
    city.country = value.country;
  }
  return city;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
