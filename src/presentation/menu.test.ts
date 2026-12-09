import { afterEach, describe, expect, test } from "bun:test";
import { parseMenuOption, renderMenu } from "./menu.ts";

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

describe("renderMenu", () => {
  test("renders the menu in cyan", () => {
    process.env.FORCE_COLOR = "1";

    const menu = renderMenu({ unit: "c", defaultCity: null, cities: [] });

    expect(menu).toContain("\x1b[36m");
    expect(menu).toContain("\x1b[0m");
  });
});

describe("parseMenuOption", () => {
  test("accepts the nine menu options", () => {
    expect(parseMenuOption("1")).toBe("1");
    expect(parseMenuOption("9")).toBe("9");
  });

  test("rejects empty and out-of-range values", () => {
    expect(parseMenuOption("")).toBeNull();
    expect(parseMenuOption("0")).toBeNull();
    expect(parseMenuOption("10")).toBeNull();
    expect(parseMenuOption("x")).toBeNull();
  });
});
