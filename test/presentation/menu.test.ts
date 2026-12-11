import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { parseMenuOption, renderMenu, renderSettingsMenu } from "../../src/presentation/menu.ts";
import { configWith, madrid, ottawa } from "../helpers/fixtures.ts";

const ORIGINAL_FORCE_COLOR = process.env.FORCE_COLOR;
const ORIGINAL_NO_COLOR = process.env.NO_COLOR;

beforeEach(() => {
  delete process.env.FORCE_COLOR;
  process.env.NO_COLOR = "1";
});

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

describe("renderMenu", () => {
  test("renders every option from 1 to 9", () => {
    const menu = renderMenu(configWith());

    expect(menu).toContain("  1. Clima de ciudad default");
    expect(menu).toContain("  2. Clima de todas las ciudades (0)");
    expect(menu).toContain("  3. Buscar y agregar ciudad");
    expect(menu).toContain("  4. Eliminar ciudad");
    expect(menu).toContain("  5. Establecer ciudad default");
    expect(menu).toContain("  6. Pronóstico 7 días (default)");
    expect(menu).toContain("  7. Pronóstico 7 días (elegir ciudad)");
    expect(menu).toContain("  8. Ajustes (°C)");
    expect(menu).toContain("  9. Salir");
  });

  test("shows the number of saved cities", () => {
    expect(renderMenu(configWith({ cities: [ottawa, madrid] }))).toContain(
      "  2. Clima de todas las ciudades (2)",
    );
  });

  test("shows the current unit in the settings option", () => {
    expect(renderMenu(configWith({ unit: "f" }))).toContain("  8. Ajustes (°F)");
  });

  test("uses a 40 character border and centers the title", () => {
    const lines = renderMenu(configWith()).split("\n");

    expect(lines[0]).toBe("═".repeat(40));
    expect(lines[1]).toBe(`${" ".repeat(14)}WEATHER CLI`);
    expect(lines.at(-1)).toBe("═".repeat(40));
  });

  test("renders the menu in cyan", () => {
    process.env.FORCE_COLOR = "1";

    const menu = renderMenu(configWith());

    expect(menu).toContain("\x1b[36m");
    expect(menu).toContain("\x1b[0m");
  });
});

describe("renderSettingsMenu", () => {
  test("shows the current unit and both choices", () => {
    const menu = renderSettingsMenu("f");

    expect(menu).toContain("Ajustes de unidad");
    expect(menu).toContain("Unidad actual: °F");
    expect(menu).toContain("1. Celsius (°C)");
    expect(menu).toContain("2. Fahrenheit (°F)");
  });
});

describe("parseMenuOption", () => {
  test("accepts the nine menu options", () => {
    for (const option of ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const) {
      expect(parseMenuOption(option)).toBe(option);
    }
  });

  test("rejects empty and out-of-range values", () => {
    expect(parseMenuOption("")).toBeNull();
    expect(parseMenuOption("0")).toBeNull();
    expect(parseMenuOption("10")).toBeNull();
    expect(parseMenuOption("x")).toBeNull();
  });

  test("requires the exact value without padding", () => {
    expect(parseMenuOption(" 1")).toBeNull();
    expect(parseMenuOption("1 ")).toBeNull();
    expect(parseMenuOption("01")).toBeNull();
  });
});
