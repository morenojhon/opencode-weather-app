import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { addCity } from "../../src/actions/addCity.ts";
import type { City } from "../../src/types/City.ts";
import type { Config } from "../../src/types/Config.ts";
import { captureConsole } from "../helpers/console.ts";
import type { CapturedConsole } from "../helpers/console.ts";
import { configWith, madrid, ottawa } from "../helpers/fixtures.ts";
import { createFakePrompter } from "../helpers/prompter.ts";

let output: CapturedConsole;

beforeEach(() => {
  output = captureConsole();
});

afterEach(() => {
  output.restore();
});

function recordedCity(city: City): { calls: City[]; save: typeof import("../../src/storage/citiesStorage.ts").addCity } {
  const calls: City[] = [];
  return {
    calls,
    save: async (value) => {
      calls.push(value);
      return configWith({ cities: [value] });
    },
  };
}

describe("addCity", () => {
  test("does nothing when the name is empty or input ends", async () => {
    for (const answers of [[""], ["   "], [null]]) {
      const prompter = createFakePrompter(answers);
      const config = configWith();

      expect(await addCity(prompter, config)).toEqual(config);
    }
    expect(output.lines).toEqual([]);
  });

  test("trims the name before geocoding", async () => {
    const names: string[] = [];
    const prompter = createFakePrompter(["  Ottawa  "]);

    await addCity(prompter, configWith(), {
      geocodeCity: async (name) => {
        names.push(name);
        return ottawa;
      },
      saveCity: async (city) => configWith({ cities: [city] }),
      saveDefaultCity: async (name) => configWith({ cities: [ottawa], defaultCity: name }),
    });

    expect(names).toEqual(["Ottawa"]);
  });

  test("reports geocoding failures and keeps the config", async () => {
    const prompter = createFakePrompter(["Atlantis"]);
    const config = configWith();

    const result = await addCity(prompter, config, {
      geocodeCity: async () => {
        throw new Error("No se encontró la ciudad.");
      },
    });

    expect(result).toEqual(config);
    expect(output.lines.join("\n")).toContain("No se encontró la ciudad.");
  });

  test("warns instead of saving a city that is already stored", async () => {
    const prompter = createFakePrompter(["ottawa"]);
    const config = configWith({ cities: [ottawa] });
    const saved: City[] = [];

    const result = await addCity(prompter, config, {
      geocodeCity: async () => ottawa,
      saveCity: async (city) => {
        saved.push(city);
        return config;
      },
    });

    expect(result).toEqual(config);
    expect(saved).toEqual([]);
    expect(output.lines.join("\n")).toContain("Ottawa ya está guardada.");
  });

  test("saves a new city and makes it default when there is none", async () => {
    const prompter = createFakePrompter(["Madrid"]);
    const { calls, save } = recordedCity(madrid);
    const defaults: string[] = [];

    const result = await addCity(prompter, configWith(), {
      geocodeCity: async () => madrid,
      saveCity: save,
      saveDefaultCity: async (name) => {
        defaults.push(name);
        return configWith({ cities: [madrid], defaultCity: name });
      },
    });

    expect(calls).toEqual([madrid]);
    expect(defaults).toEqual(["Madrid"]);
    expect(result.defaultCity).toBe("Madrid");
    expect(output.lines.join("\n")).toContain("Ciudad agregada: Madrid.");
    expect(output.lines.join("\n")).toContain("Madrid queda como ciudad default.");
  });

  test("includes the country in the success message", async () => {
    const prompter = createFakePrompter(["Ottawa"]);

    await addCity(prompter, configWith({ defaultCity: "Madrid", cities: [madrid] }), {
      geocodeCity: async () => ottawa,
      saveCity: async (city) => configWith({ cities: [madrid, city], defaultCity: "Madrid" }),
    });

    expect(output.lines.join("\n")).toContain("Ciudad agregada: Ottawa (Canadá).");
  });

  test("keeps an existing default city", async () => {
    const prompter = createFakePrompter(["Madrid"]);
    const config = configWith({ defaultCity: "Madrid", cities: [madrid] });
    const defaults: string[] = [];

    const result = await addCity(prompter, config, {
      geocodeCity: async () => ({ ...madrid, name: "Lisboa" }),
      saveCity: async (city) => ({ ...config, cities: [madrid, city] }),
      saveDefaultCity: async (name) => {
        defaults.push(name);
        return config;
      },
    });

    expect(result.defaultCity).toBe("Madrid");
    expect(defaults).toEqual([]);
    expect(output.lines.join("\n")).not.toContain("queda como ciudad default");
  });
});
