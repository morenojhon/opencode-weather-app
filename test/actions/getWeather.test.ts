import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { getAllWeather, getDefaultWeather, getWeather } from "../../src/actions/getWeather.ts";
import type { City } from "../../src/types/City.ts";
import type { Unit } from "../../src/types/Config.ts";
import { captureConsole } from "../helpers/console.ts";
import type { CapturedConsole } from "../helpers/console.ts";
import { configWith, madrid, ottawa } from "../helpers/fixtures.ts";

let output: CapturedConsole;

beforeEach(() => {
  output = captureConsole();
});

afterEach(() => {
  output.restore();
});

describe("getWeather", () => {
  test("logs the weather card for a city", async () => {
    const calls: { city: City; unit: Unit }[] = [];

    await getWeather(madrid, "c", {
      getCurrentTemperature: async (city, unit) => {
        calls.push({ city, unit });
        return { temperature: 12.5 };
      },
    });

    expect(calls).toEqual([{ city: madrid, unit: "c" }]);
    expect(output.lines).toEqual(["  Madrid: 12.5 °C"]);
  });

  test("reports API failures without throwing", async () => {
    await getWeather(madrid, "c", {
      getCurrentTemperature: async () => {
        throw new Error("No se pudo conectar con el servicio del clima.");
      },
    });

    expect(output.lines.join("\n")).toContain("No se pudo conectar");
  });
});

describe("getDefaultWeather", () => {
  test("warns when there is no default city", async () => {
    let called = false;

    await getDefaultWeather(configWith(), {
      getCurrentTemperature: async () => {
        called = true;
        return { temperature: 1 };
      },
    });

    expect(called).toBe(false);
    expect(output.lines.join("\n")).toContain("No tienes una ciudad default");
  });

  test("warns when the default city is no longer saved", async () => {
    let called = false;

    await getDefaultWeather(configWith({ defaultCity: "Ottawa" }), {
      getCurrentTemperature: async () => {
        called = true;
        return { temperature: 1 };
      },
    });

    expect(called).toBe(false);
    expect(output.lines.join("\n")).toContain("La ciudad default ya no está guardada");
  });

  test("fetches the weather for the default city and unit", async () => {
    const calls: { city: City; unit: Unit }[] = [];

    await getDefaultWeather(
      configWith({ unit: "f", defaultCity: "Ottawa", cities: [ottawa] }),
      {
        getCurrentTemperature: async (city, unit) => {
          calls.push({ city, unit });
          return { temperature: 60 };
        },
      },
    );

    expect(calls).toEqual([{ city: ottawa, unit: "f" }]);
    expect(output.lines).toEqual(["  Ottawa (Canadá): 60.0 °F"]);
  });
});

describe("getAllWeather", () => {
  test("warns when there are no saved cities", async () => {
    let called = false;

    await getAllWeather(configWith(), {
      getCurrentTemperature: async () => {
        called = true;
        return { temperature: 1 };
      },
    });

    expect(called).toBe(false);
    expect(output.lines.join("\n")).toContain("No tienes ciudades guardadas");
  });

  test("fetches every city in order", async () => {
    const calls: City[] = [];

    await getAllWeather(configWith({ unit: "f", cities: [ottawa, madrid] }), {
      getCurrentTemperature: async (city) => {
        calls.push(city);
        return { temperature: city.name === "Ottawa" ? 60 : 68 };
      },
    });

    expect(calls).toEqual([ottawa, madrid]);
    expect(output.lines).toEqual([
      "  Ottawa (Canadá): 60.0 °F",
      "  Madrid: 68.0 °F",
    ]);
  });

  test("keeps going after one city fails", async () => {
    await getAllWeather(configWith({ cities: [ottawa, madrid] }), {
      getCurrentTemperature: async (city) => {
        if (city.name === "Ottawa") {
          throw new Error("servicio caído");
        }
        return { temperature: 20 };
      },
    });

    expect(output.lines.join("\n")).toContain("servicio caído");
    expect(output.lines.join("\n")).toContain("Madrid: 20.0 °C");
  });
});
