import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  getChosenForecast,
  getDefaultForecast,
  getForecast,
} from "../../src/actions/getForecast.ts";
import type { City } from "../../src/types/City.ts";
import { captureConsole } from "../helpers/console.ts";
import type { CapturedConsole } from "../helpers/console.ts";
import { configWith, madrid, ottawa, sampleForecast } from "../helpers/fixtures.ts";
import { createFakePrompter } from "../helpers/prompter.ts";

let output: CapturedConsole;

beforeEach(() => {
  output = captureConsole();
});

afterEach(() => {
  output.restore();
});

describe("getForecast", () => {
  test("logs the forecast card for a city", async () => {
    const calls: City[] = [];

    await getForecast(madrid, configWith(), {
      getDailyForecast: async (city) => {
        calls.push(city);
        return sampleForecast;
      },
    });

    expect(calls).toEqual([madrid]);
    expect(output.lines).toHaveLength(1);
    expect(output.lines[0]).toContain("Madrid: Pronóstico 7 días");
    expect(output.lines[0]).toContain("hoy");
    expect(output.lines[0]).toContain("máx 12.5 °C");
  });

  test("reports API failures without throwing", async () => {
    await getForecast(madrid, configWith(), {
      getDailyForecast: async () => {
        throw new Error("sin datos diarios");
      },
    });

    expect(output.lines.join("\n")).toContain("sin datos diarios");
  });
});

describe("getDefaultForecast", () => {
  test("warns when there is no default city", async () => {
    let called = false;

    await getDefaultForecast(configWith(), {
      getDailyForecast: async () => {
        called = true;
        return sampleForecast;
      },
    });

    expect(called).toBe(false);
    expect(output.lines.join("\n")).toContain("No tienes una ciudad default");
  });

  test("warns when the default city is no longer saved", async () => {
    let called = false;

    await getDefaultForecast(configWith({ defaultCity: "Ottawa" }), {
      getDailyForecast: async () => {
        called = true;
        return sampleForecast;
      },
    });

    expect(called).toBe(false);
    expect(output.lines.join("\n")).toContain("La ciudad default ya no está guardada");
  });

  test("fetches the forecast for the default city", async () => {
    const calls: City[] = [];

    await getDefaultForecast(
      configWith({ defaultCity: "Ottawa", cities: [ottawa] }),
      {
        getDailyForecast: async (city) => {
          calls.push(city);
          return sampleForecast;
        },
      },
    );

    expect(calls).toEqual([ottawa]);
    expect(output.lines.join("\n")).toContain("Ottawa (Canadá): Pronóstico 7 días");
  });
});

describe("getChosenForecast", () => {
  test("warns when there are no saved cities", async () => {
    const prompter = createFakePrompter(["1"]);
    let called = false;

    await getChosenForecast(prompter, configWith(), {
      getDailyForecast: async () => {
        called = true;
        return sampleForecast;
      },
    });

    expect(called).toBe(false);
    expect(prompter.messages).toEqual([]);
    expect(output.lines.join("\n")).toContain("No tienes ciudades guardadas");
  });

  test("fetches the forecast for the selected city", async () => {
    const prompter = createFakePrompter(["2"]);
    const calls: City[] = [];

    await getChosenForecast(prompter, configWith({ cities: [ottawa, madrid] }), {
      getDailyForecast: async (city) => {
        calls.push(city);
        return sampleForecast;
      },
    });

    expect(calls).toEqual([madrid]);
    expect(output.lines.join("\n")).toContain("  2. Madrid");
    expect(output.lines.join("\n")).toContain("Madrid: Pronóstico 7 días");
  });

  test("does nothing when the selection is cancelled", async () => {
    const prompter = createFakePrompter([""]);
    let called = false;

    await getChosenForecast(prompter, configWith({ cities: [ottawa] }), {
      getDailyForecast: async () => {
        called = true;
        return sampleForecast;
      },
    });

    expect(called).toBe(false);
    expect(prompter.messages).toHaveLength(1);
  });
});
