import { describe, expect, test } from "bun:test";
import {
  dailyForecastUrl,
  forecastUrl,
  getCurrentTemperature,
  getDailyForecast,
} from "../../src/api/weather.ts";
import type { City } from "../../src/types/City.ts";
import { stubFetch } from "../helpers/http.ts";

const ottawa: City = { name: "Ottawa", latitude: 45.41117, longitude: -75.69812 };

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

describe("dailyForecastUrl", () => {
  test("requests seven days of maxima and minima in local time", () => {
    const url = new URL(dailyForecastUrl(ottawa, "c"));

    expect(url.searchParams.get("latitude")).toBe("45.41117");
    expect(url.searchParams.get("longitude")).toBe("-75.69812");
    expect(url.searchParams.get("daily")).toBe("temperature_2m_max,temperature_2m_min");
    expect(url.searchParams.get("forecast_days")).toBe("7");
    expect(url.searchParams.get("timezone")).toBe("auto");
    expect(url.searchParams.has("temperature_unit")).toBe(false);
  });

  test("switches to Fahrenheit when the unit is f", () => {
    const url = new URL(dailyForecastUrl(ottawa, "f"));

    expect(url.searchParams.get("temperature_unit")).toBe("fahrenheit");
  });
});

describe("getCurrentTemperature", () => {
  test("reads temperature_2m from the response", async () => {
    const { fetcher, urls } = stubFetch({ current: { temperature_2m: 12.5 } });

    const weather = await getCurrentTemperature(ottawa, "f", { fetch: fetcher });

    expect(weather.temperature).toBe(12.5);
    expect(new URL(String(urls[0])).searchParams.get("temperature_unit")).toBe("fahrenheit");
  });

  test("accepts negative and zero temperatures", async () => {
    const { fetcher } = stubFetch({ current: { temperature_2m: 0 } });

    expect((await getCurrentTemperature(ottawa, "c", { fetch: fetcher })).temperature).toBe(0);
  });

  test("throws when the payload has no current temperature", async () => {
    const { fetcher } = stubFetch({ current: {} });

    await expect(getCurrentTemperature(ottawa, "c", { fetch: fetcher })).rejects.toThrow(
      /no incluye la temperatura/,
    );
  });

  test("throws when current is missing entirely", async () => {
    const { fetcher } = stubFetch({});

    await expect(getCurrentTemperature(ottawa, "c", { fetch: fetcher })).rejects.toThrow(
      /no incluye la temperatura/,
    );
  });

  test("throws when the temperature is not a number", async () => {
    const { fetcher } = stubFetch({ current: { temperature_2m: "12.5" } });

    await expect(getCurrentTemperature(ottawa, "c", { fetch: fetcher })).rejects.toThrow(
      /no incluye la temperatura/,
    );
  });
});

describe("getDailyForecast", () => {
  const daily = {
    time: ["2026-12-09", "2026-12-10", "2026-12-11"],
    temperature_2m_max: [12.5, 10.1, 8.4],
    temperature_2m_min: [4.5, 3.2, 1.8],
  };

  test("maps each day to its maximum and minimum", async () => {
    const { fetcher, urls } = stubFetch({ daily });

    const forecast = await getDailyForecast(ottawa, "f", { fetch: fetcher });

    expect(forecast).toEqual([
      { date: "2026-12-09", max: 12.5, min: 4.5 },
      { date: "2026-12-10", max: 10.1, min: 3.2 },
      { date: "2026-12-11", max: 8.4, min: 1.8 },
    ]);
    expect(new URL(String(urls[0])).searchParams.get("forecast_days")).toBe("7");
  });

  test("throws when the daily arrays are missing", async () => {
    const { fetcher } = stubFetch({ daily: {} });

    await expect(getDailyForecast(ottawa, "c", { fetch: fetcher })).rejects.toThrow(
      /no incluye los datos diarios/,
    );
  });

  test("throws when daily is missing entirely", async () => {
    const { fetcher } = stubFetch({});

    await expect(getDailyForecast(ottawa, "c", { fetch: fetcher })).rejects.toThrow(
      /no incluye los datos diarios/,
    );
  });

  test("throws when the daily arrays have different lengths", async () => {
    const { fetcher } = stubFetch({
      daily: { ...daily, temperature_2m_min: [4.5, 3.2] },
    });

    await expect(getDailyForecast(ottawa, "c", { fetch: fetcher })).rejects.toThrow(
      /no incluye los datos diarios/,
    );
  });

  test("throws when the daily arrays are empty", async () => {
    const { fetcher } = stubFetch({
      daily: { time: [], temperature_2m_max: [], temperature_2m_min: [] },
    });

    await expect(getDailyForecast(ottawa, "c", { fetch: fetcher })).rejects.toThrow(
      /no incluye los datos diarios/,
    );
  });

  test("throws when a date is not a string", async () => {
    const { fetcher } = stubFetch({
      daily: { ...daily, time: ["2026-12-09", 20261210, "2026-12-11"] },
    });

    await expect(getDailyForecast(ottawa, "c", { fetch: fetcher })).rejects.toThrow(
      /no incluye los datos diarios/,
    );
  });

  test("throws when a maximum or minimum is not a number", async () => {
    const { fetcher } = stubFetch({
      daily: { ...daily, temperature_2m_max: [12.5, "10.1", 8.4] },
    });

    await expect(getDailyForecast(ottawa, "c", { fetch: fetcher })).rejects.toThrow(
      /no incluye los datos diarios/,
    );
  });
});
