import { afterEach, describe, expect, test } from "bun:test";
import { renderMenu, renderWeatherCard } from "./ui.ts";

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
});
