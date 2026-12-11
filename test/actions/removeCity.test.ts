import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { removeCity } from "../../src/actions/removeCity.ts";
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

describe("removeCity", () => {
  test("warns when there are no saved cities", async () => {
    const prompter = createFakePrompter(["1"]);
    const config = configWith();

    expect(await removeCity(prompter, config)).toEqual(config);
    expect(prompter.messages).toEqual([]);
    expect(output.lines.join("\n")).toContain("No tienes ciudades guardadas");
  });

  test("does nothing when the selection is cancelled", async () => {
    const prompter = createFakePrompter([""]);
    const config = configWith({ cities: [ottawa, madrid] });
    const removed: string[] = [];

    const result = await removeCity(prompter, config, {
      removeCity: async (name) => {
        removed.push(name);
        return config;
      },
    });

    expect(result).toEqual(config);
    expect(removed).toEqual([]);
  });

  test("removes the selected city and reports it", async () => {
    const prompter = createFakePrompter(["1"]);
    const config = configWith({ cities: [ottawa, madrid], defaultCity: "Ottawa" });
    const removed: string[] = [];
    const updated: Config = { ...config, cities: [madrid], defaultCity: null };

    const result = await removeCity(prompter, config, {
      removeCity: async (name) => {
        removed.push(name);
        return updated;
      },
    });

    expect(removed).toEqual(["Ottawa"]);
    expect(result).toEqual(updated);
    expect(output.lines.join("\n")).toContain("Ciudad eliminada: Ottawa.");
  });

  test("does nothing when the selection is out of range", async () => {
    const prompter = createFakePrompter(["5"]);
    const config = configWith({ cities: [ottawa] });
    const removed: string[] = [];

    const result = await removeCity(prompter, config, {
      removeCity: async (name) => {
        removed.push(name);
        return config;
      },
    });

    expect(result).toEqual(config);
    expect(removed).toEqual([]);
    expect(output.lines.join("\n")).toContain("Opción inválida.");
  });
});
