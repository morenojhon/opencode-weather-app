import { describe, expect, test } from "bun:test";
import { geocodeCity, geocodingUrl } from "../../src/api/geocoding.ts";
import type { City } from "../../src/types/City.ts";
import { stubFetch } from "../helpers/http.ts";

const ottawa: City = { name: "Ottawa", latitude: 45.41117, longitude: -75.69812 };

describe("geocodingUrl", () => {
  test("asks for a single Spanish result in JSON", () => {
    const url = new URL(geocodingUrl("Ottawa"));

    expect(url.origin + url.pathname).toBe("https://geocoding-api.open-meteo.com/v1/search");
    expect(url.searchParams.get("name")).toBe("Ottawa");
    expect(url.searchParams.get("count")).toBe("1");
    expect(url.searchParams.get("language")).toBe("es");
    expect(url.searchParams.get("format")).toBe("json");
  });

  test("encodes city names with spaces and accents", () => {
    const url = new URL(geocodingUrl("Nueva York"));

    expect(url.searchParams.get("name")).toBe("Nueva York");
  });
});

describe("geocodeCity", () => {
  test("maps the first result and ignores extra fields", async () => {
    const { fetcher, urls } = stubFetch({
      results: [{ ...ottawa, country: "Canadá", admin1: "Ontario", timezone: "America/Toronto" }],
    });

    const city = await geocodeCity("Ottawa", { fetch: fetcher });

    expect(city).toEqual({ ...ottawa, country: "Canadá" });
    expect(urls).toHaveLength(1);
  });

  test("omits an empty country", async () => {
    const { fetcher } = stubFetch({
      results: [{ ...ottawa, country: "   " }],
    });

    const city = await geocodeCity("Ottawa", { fetch: fetcher });

    expect(city).toEqual(ottawa);
    expect(city.country).toBeUndefined();
  });

  test("ignores results after the first one", async () => {
    const { fetcher } = stubFetch({
      results: [ottawa, { name: "Madrid", latitude: 40.4, longitude: -3.7 }],
    });

    const city = await geocodeCity("Ottawa", { fetch: fetcher });

    expect(city.name).toBe("Ottawa");
  });

  test("throws a friendly error when there are no results", async () => {
    const { fetcher } = stubFetch({});

    await expect(geocodeCity("Atlantis", { fetch: fetcher })).rejects.toThrow(/No se encontró/);
  });

  test("throws when results is not an array", async () => {
    const { fetcher } = stubFetch({ results: { name: "Ottawa" } });

    await expect(geocodeCity("Ottawa", { fetch: fetcher })).rejects.toThrow(/No se encontró/);
  });

  test("throws when the first result has no name", async () => {
    const { fetcher } = stubFetch({ results: [{ latitude: 45, longitude: -75 }] });

    await expect(geocodeCity("Ottawa", { fetch: fetcher })).rejects.toThrow(/No se encontró/);
  });

  test("throws when the first result has no coordinates", async () => {
    const { fetcher } = stubFetch({ results: [{ name: "Ottawa", latitude: "45" }] });

    await expect(geocodeCity("Ottawa", { fetch: fetcher })).rejects.toThrow(/No se encontró/);
  });

  test("reports the HTTP status on failure", async () => {
    const { fetcher } = stubFetch({}, 500);

    await expect(geocodeCity("Ottawa", { fetch: fetcher })).rejects.toThrow(/500/);
  });
});
