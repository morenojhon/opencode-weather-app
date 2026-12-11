import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  describeError,
  renderCityLabel,
  renderCityList,
  renderForecastCard,
  renderWeatherCard,
  showError,
  showSuccess,
  showWarning,
} from "../../src/presentation/output.ts";
import { captureConsole } from "../helpers/console.ts";
import type { CapturedConsole } from "../helpers/console.ts";
import { madrid, ottawa, sampleForecast } from "../helpers/fixtures.ts";

const ORIGINAL_FORCE_COLOR = process.env.FORCE_COLOR;
const ORIGINAL_NO_COLOR = process.env.NO_COLOR;

let output: CapturedConsole;

beforeEach(() => {
  delete process.env.FORCE_COLOR;
  process.env.NO_COLOR = "1";
  output = captureConsole();
});

afterEach(() => {
  output.restore();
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

describe("renderCityLabel", () => {
  test("adds the country when present", () => {
    expect(renderCityLabel(ottawa)).toBe("Ottawa (Canadá)");
  });

  test("omits the parentheses without a country", () => {
    expect(renderCityLabel(madrid)).toBe("Madrid");
  });
});

describe("renderWeatherCard", () => {
  test("renders the temperature and leaves the city plain", () => {
    const card = renderWeatherCard(madrid, { temperature: 12.5 }, "c");

    expect(card).toBe("Madrid: 12.5 °C");
  });

  test("includes the country in the label", () => {
    const card = renderWeatherCard(ottawa, { temperature: 12.5 }, "f");

    expect(card).toBe("Ottawa (Canadá): 12.5 °F");
  });

  test("renders the temperature in yellow when color is enabled", () => {
    process.env.FORCE_COLOR = "1";

    const card = renderWeatherCard(madrid, { temperature: 12.5 }, "c");

    expect(card).toBe("Madrid: \x1b[33m12.5 °C\x1b[0m");
  });
});

describe("renderForecastCard", () => {
  test("renders a seven day forecast with maxima and minima", () => {
    const card = renderForecastCard(madrid, sampleForecast, "c");
    const lines = card.split("\n");

    expect(lines[0]).toBe("  Madrid: Pronóstico 7 días");
    expect(lines).toHaveLength(sampleForecast.length + 1);
    expect(lines[1]).toBe("  hoy  09 dic   máx 12.5 °C   mín 4.5 °C");
    expect(lines[2]).toContain("jue");
    expect(lines[2]).toContain("10 dic");
    expect(lines[2]).toContain("máx 10.1 °C");
    expect(lines[2]).toContain("mín 3.2 °C");
  });

  test("shows the country in the title", () => {
    const card = renderForecastCard(ottawa, sampleForecast, "c");

    expect(card.split("\n")[0]).toBe("  Ottawa (Canadá): Pronóstico 7 días");
  });

  test("renders forecast temperatures in yellow when color is enabled", () => {
    process.env.FORCE_COLOR = "1";

    const card = renderForecastCard(madrid, [sampleForecast[0]!], "c");

    expect(card).toContain("\x1b[33m12.5 °C\x1b[0m");
    expect(card).toContain("\x1b[33m4.5 °C\x1b[0m");
  });
});

describe("renderCityList", () => {
  test("numbers the cities and marks the default ignoring case", () => {
    const list = renderCityList([ottawa, madrid], "ottawa");

    expect(list).toBe("  1. Ottawa *\n  2. Madrid");
  });

  test("renders an empty string without cities", () => {
    expect(renderCityList([], null)).toBe("");
  });
});

describe("describeError", () => {
  test("returns the message of an Error", () => {
    expect(describeError(new Error("boom"))).toBe("boom");
  });

  test("stringifies other values", () => {
    expect(describeError("boom")).toBe("boom");
    expect(describeError(42)).toBe("42");
  });
});

describe("show helpers", () => {
  test("logs errors, warnings and successes with two leading spaces", () => {
    showError("falló");
    showWarning("cuidado");
    showSuccess("listo");

    expect(output.lines).toEqual(["  falló", "  cuidado", "  listo"]);
  });
});
