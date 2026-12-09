import { afterEach, describe, expect, test } from "bun:test";
import { renderForecastCard, renderMenu, renderWeatherCard } from "./ui.ts";

const ORIGINAL_FORCE_COLOR = process.env.FORCE_COLOR;
const ORIGINAL_NO_COLOR = process.env.NO_COLOR;

afterEach(() => {
  if (ORIGINAL_FORCE_COLOR === undefined) {
    delete process.env.FORCE_COLOR;
  } else {
    process.env.FORCE_COLOR = ORIGINAL_FORCE_COLOR;
  }
  if (ORIGINAL_NO_COLOR === undefined) {
    delete process.env.NO_COLOR;
  } else {
    process.env.NO_COLOR = ORIGINAL_NO_COLOR;
  }
});

describe("colored rendering", () => {
  test("renders the menu in cyan", () => {
    process.env.FORCE_COLOR = "1";

    const menu = renderMenu({ unit: "c", defaultCity: null, cities: [] });

    expect(menu).toContain("\x1b[36m");
    expect(menu).toContain("\x1b[0m");
  });

  test("renders the temperature in yellow and leaves the city plain", () => {
    process.env.FORCE_COLOR = "1";

    const card = renderWeatherCard({ name: "Ottawa", latitude: 45, longitude: -75 }, { temperature: 12.5 }, "c");

    expect(card).toBe("Ottawa: \x1b[33m12.5 °C\x1b[0m");
  });

  test("renders plain text when color is disabled", () => {
    process.env.NO_COLOR = "1";
    delete process.env.FORCE_COLOR;

    const card = renderWeatherCard({ name: "Ottawa", latitude: 45, longitude: -75 }, { temperature: 12.5 }, "c");

    expect(card).toBe("Ottawa: 12.5 °C");
  });

  test("renders a seven day forecast with maxima and minima", () => {
    process.env.NO_COLOR = "1";
    delete process.env.FORCE_COLOR;

    const card = renderForecastCard(
      { name: "Ottawa", latitude: 45, longitude: -75 },
      [
        { date: "2026-12-09", max: 12.5, min: 4.5 },
        { date: "2026-12-10", max: 10.1, min: 3.2 },
      ],
      "c",
    );
    const lines = card.split("\n");

    expect(lines[0]).toBe("  Ottawa: Pronóstico 7 días");
    expect(lines[1]).toContain("hoy");
    expect(lines[1]).toContain("12.5 °C");
    expect(lines[1]).toContain("4.5 °C");
    expect(lines[2]).toContain("10.1 °C");
    expect(lines[2]).toContain("3.2 °C");
  });

  test("renders forecast temperatures in yellow when color is enabled", () => {
    process.env.FORCE_COLOR = "1";

    const card = renderForecastCard(
      { name: "Ottawa", latitude: 45, longitude: -75 },
      [{ date: "2026-12-09", max: 12.5, min: 4.5 }],
      "c",
    );

    expect(card).toContain("\x1b[33m12.5 °C\x1b[0m");
    expect(card).toContain("\x1b[33m4.5 °C\x1b[0m");
  });
});
