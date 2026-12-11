import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { listCities, selectCity } from "../../src/actions/listCities.ts";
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

describe("listCities", () => {
  test("numbers the cities and marks the default", () => {
    listCities(configWith({ cities: [ottawa, madrid], defaultCity: "Ottawa" }));

    expect(output.lines).toEqual([
      "  1. Ottawa *\n  2. Madrid",
      "  (*) ciudad default",
    ]);
  });

  test("logs only the legend without cities", () => {
    listCities(configWith());

    expect(output.lines).toEqual(["", "  (*) ciudad default"]);
  });
});

describe("selectCity", () => {
  test("returns the city at the answered position", async () => {
    const prompter = createFakePrompter(["2"]);

    const city = await selectCity(prompter, configWith({ cities: [ottawa, madrid] }), "  Número: ");

    expect(city).toEqual(madrid);
    expect(prompter.messages).toEqual(["  Número: "]);
    expect(output.lines.join("\n")).toContain("  1. Ottawa");
  });

  test("returns undefined when the answer is invalid or empty", async () => {
    for (const answers of [["99"], [""], [null], ["x"]]) {
      const prompter = createFakePrompter(answers);

      expect(await selectCity(prompter, configWith({ cities: [ottawa] }), "  Número: ")).toBeUndefined();
    }
  });

  test("returns undefined for an empty city list", async () => {
    const prompter = createFakePrompter(["1"]);

    expect(await selectCity(prompter, configWith(), "  Número: ")).toBeUndefined();
  });
});
