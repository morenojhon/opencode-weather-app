import { describe, expect, test } from "bun:test";
import { forecastUrl, geocodeCity, geocodingUrl, getCurrentTemperature } from "./api.ts";
import type { City } from "./types.ts";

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

describe("forecastUrl", () => {
  test("requests the current temperature in Celsius by default", () => {
    const url = new URL(forecastUrl(ottawa, "c"));

    expect(url.searchParams.get("latitude")).toBe("45.41117");
    expect(url.searchParams.get("longitude")).toBe("-75.69812");
    expect(url.searchParams.get("current")).toBe("temperature_2m");
    expect(url.searchParams.has("temperature_unit")).toBe(false);
  });

  test("switches to Fahrenheit when the unit is f", () => {
    const url = new URL(forecastUrl(ottawa, "f"));

    expect(url.searchParams.get("temperature_unit")).toBe("fahrenheit");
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

describe("getCurrentTemperature", () => {
  test("reads temperature_2m from the response", async () => {
    const { fetcher, urls } = stubFetch({ current: { temperature_2m: 12.5 } });

    const weather = await getCurrentTemperature(ottawa, "f", { fetch: fetcher });

    expect(weather.temperature).toBe(12.5);
    expect(new URL(String(urls[0])).searchParams.get("temperature_unit")).toBe("fahrenheit");
  });

  test("throws when the payload has no current temperature", async () => {
    const { fetcher } = stubFetch({ current: {} });

    await expect(getCurrentTemperature(ottawa, "c", { fetch: fetcher })).rejects.toThrow(
      /no incluye la temperatura/,
    );
  });
});
