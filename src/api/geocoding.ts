import type { City } from "../types/City.ts";
import { GEOCODING_ENDPOINT, GEOCODING_LANGUAGE } from "../utils/constants.ts";
import { isRecord, requestJson } from "./client.ts";
import type { ApiOptions } from "./client.ts";

export function geocodingUrl(name: string): string {
  const url = new URL(GEOCODING_ENDPOINT);
  url.searchParams.set("name", name);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", GEOCODING_LANGUAGE);
  url.searchParams.set("format", "json");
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
