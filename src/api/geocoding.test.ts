import { describe, expect, test } from "bun:test";
import { geocodeCity, geocodingUrl } from "./geocoding.ts";
import type { City } from "../types/City.ts";

const ottawa: City = { name: "Ottawa", latitude: 45.41117, longitude: -75.69812 };

function stubFetch(payload: unknown, status = 200): { fetcher: typeof fetch; urls: string[] } {
  const urls: string[] = [];
  const fetcher = (async (input: string | URL | Request) => {
    urls.push(String(input));
    return new Response(JSON.stringify(payload), { status });
  }) as unknown as typeof fetch;
  return { fetcher, urls };
}

describe("geocodingUrl", () => {
  test("asks for a single Spanish result in JSON", () => {
    const url = new URL(geocodingUrl("Ottawa"));

    expect(url.origin + url.pathname).toBe("https://geocoding-api.open-meteo.com/v1/search");
    expect(url.searchParams.get("name")).toBe("Ottawa");
    expect(url.searchParams.get("count")).toBe("1");
    expect(url.searchParams.get("language")).toBe("es");
    expect(url.searchParams.get("format")).toBe("json");
  });
});

describe("geocodeCity", () => {
  test("maps the first result and ignores extra fields", async () => {
    const { fetcher, urls } = stubFetch({
      results: [{ ...ottawa, country: "Canadá", admin1: "Ontario" }],
    });

    const city = await geocodeCity("Ottawa", { fetch: fetcher });

    expect(city).toEqual({ ...ottawa, country: "Canadá" });
    expect(urls).toHaveLength(1);
  });

  test("throws a friendly error when there are no results", async () => {
    const { fetcher } = stubFetch({});

    await expect(geocodeCity("Atlantis", { fetch: fetcher })).rejects.toThrow(/No se encontró/);
  });

  test("reports the HTTP status on failure", async () => {
    const { fetcher } = stubFetch({}, 500);

    await expect(geocodeCity("Ottawa", { fetch: fetcher })).rejects.toThrow(/500/);
  });
});
