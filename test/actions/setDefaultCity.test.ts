import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { setDefaultCity } from "../../src/actions/setDefaultCity.ts";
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

describe("setDefaultCity", () => {
  test("warns when there are no saved cities", async () => {
    const prompter = createFakePrompter(["1"]);
    const config = configWith();

    expect(await setDefaultCity(prompter, config)).toEqual(config);
    expect(prompter.messages).toEqual([]);
    expect(output.lines.join("\n")).toContain("No tienes ciudades guardadas");
  });

  test("does nothing when the selection is cancelled", async () => {
    const prompter = createFakePrompter([null]);
    const config = configWith({ cities: [ottawa] });
    const saved: string[] = [];

    const result = await setDefaultCity(prompter, config, {
      setDefaultCity: async (name) => {
        saved.push(name);
        return config;
      },
    });

    expect(result).toEqual(config);
    expect(saved).toEqual([]);
  });

  test("persists the selected city and reports it", async () => {
    const prompter = createFakePrompter(["2"]);
    const config = configWith({ cities: [ottawa, madrid] });
    const saved: string[] = [];

    const result = await setDefaultCity(prompter, config, {
      setDefaultCity: async (name) => {
        saved.push(name);
        return { ...config, defaultCity: name };
      },
    });

    expect(saved).toEqual(["Madrid"]);
    expect(result.defaultCity).toBe("Madrid");
    expect(output.lines.join("\n")).toContain("Ciudad default: Madrid.");
  });

  test("propagates storage failures", async () => {
    const prompter = createFakePrompter(["1"]);

    await expect(
      setDefaultCity(prompter, configWith({ cities: [ottawa] }), {
        setDefaultCity: async () => {
          throw new Error("La ciudad no está guardada.");
        },
      }),
    ).rejects.toThrow(/no está guardada/);
  });
});
