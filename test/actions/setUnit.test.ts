import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { setUnit } from "../../src/actions/setUnit.ts";
import type { Unit } from "../../src/types/Config.ts";
import { captureConsole } from "../helpers/console.ts";
import type { CapturedConsole } from "../helpers/console.ts";
import { configWith, madrid } from "../helpers/fixtures.ts";
import { createFakePrompter } from "../helpers/prompter.ts";

let output: CapturedConsole;

beforeEach(() => {
  output = captureConsole();
});

afterEach(() => {
  output.restore();
});

function unitSaver(): { units: Unit[]; save: (unit: Unit) => Promise<ReturnType<typeof configWith>> } {
  const units: Unit[] = [];
  return {
    units,
    save: async (unit) => {
      units.push(unit);
      return configWith({ unit, cities: [madrid] });
    },
  };
}

describe("setUnit", () => {
  test("shows the settings menu with the current unit", async () => {
    const prompter = createFakePrompter([""]);

    await setUnit(prompter, configWith({ unit: "f" }));

    expect(output.lines.join("\n")).toContain("Unidad actual: °F");
    expect(output.lines.join("\n")).toContain("1. Celsius (°C)");
  });

  test("saves Celsius when option 1 is chosen", async () => {
    const prompter = createFakePrompter(["1"]);
    const { units, save } = unitSaver();

    const result = await setUnit(prompter, configWith({ unit: "f" }), { saveUnit: save });

    expect(units).toEqual(["c"]);
    expect(result.unit).toBe("c");
    expect(output.lines.join("\n")).toContain("Unidad establecida en °C.");
  });

  test("saves Fahrenheit when option 2 is chosen", async () => {
    const prompter = createFakePrompter([" 2 "]);
    const { units, save } = unitSaver();

    const result = await setUnit(prompter, configWith(), { saveUnit: save });

    expect(units).toEqual(["f"]);
    expect(result.unit).toBe("f");
    expect(output.lines.join("\n")).toContain("Unidad establecida en °F.");
  });

  test("cancels on an empty answer or end of input", async () => {
    for (const answers of [[""], [null], ["   "]]) {
      const config = configWith({ unit: "f" });
      const { units, save } = unitSaver();

      const result = await setUnit(createFakePrompter(answers), config, { saveUnit: save });

      expect(result).toEqual(config);
      expect(units).toEqual([]);
    }
    expect(output.lines.join("\n")).not.toContain("Opción inválida");
  });

  test("rejects any other answer without saving", async () => {
    const prompter = createFakePrompter(["3"]);
    const config = configWith();
    const { units, save } = unitSaver();

    const result = await setUnit(prompter, config, { saveUnit: save });

    expect(result).toEqual(config);
    expect(units).toEqual([]);
    expect(output.lines.join("\n")).toContain("Opción inválida.");
  });
});
