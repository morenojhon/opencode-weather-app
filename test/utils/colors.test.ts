import { afterEach, describe, expect, test } from "bun:test";
import { colorEnabled, cyan, paint } from "../../src/utils/colors.ts";

const ORIGINAL = {
  FORCE_COLOR: process.env.FORCE_COLOR,
  NO_COLOR: process.env.NO_COLOR,
  TERM: process.env.TERM,
};

function setEnv(name: "FORCE_COLOR" | "NO_COLOR" | "TERM", value: string | undefined): void {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}

afterEach(() => {
  setEnv("FORCE_COLOR", ORIGINAL.FORCE_COLOR);
  setEnv("NO_COLOR", ORIGINAL.NO_COLOR);
  setEnv("TERM", ORIGINAL.TERM);
});

describe("paint", () => {
  test("wraps text with the ANSI code and resets it", () => {
    expect(paint("cyan", "hola", true)).toBe("\x1b[36mhola\x1b[0m");
    expect(paint("yellow", "12.5 °C", true)).toBe("\x1b[33m12.5 °C\x1b[0m");
    expect(paint("green", "ok", true)).toBe("\x1b[32mok\x1b[0m");
    expect(paint("red", "error", true)).toBe("\x1b[31merror\x1b[0m");
  });

  test("returns plain text when disabled", () => {
    expect(paint("red", "error", false)).toBe("error");
    expect(cyan("hola", false)).toBe("hola");
  });
});

describe("colorEnabled", () => {
  test("is enabled when FORCE_COLOR is set", () => {
    process.env.FORCE_COLOR = "1";
    expect(colorEnabled()).toBe(true);
  });

  test("is disabled with FORCE_COLOR=0", () => {
    process.env.FORCE_COLOR = "0";
    expect(colorEnabled()).toBe(false);
  });

  test("is disabled with FORCE_COLOR=false", () => {
    process.env.FORCE_COLOR = "false";
    expect(colorEnabled()).toBe(false);
  });

  test("FORCE_COLOR overrides NO_COLOR and TERM=dumb", () => {
    process.env.FORCE_COLOR = "1";
    process.env.NO_COLOR = "1";
    process.env.TERM = "dumb";
    expect(colorEnabled()).toBe(true);
  });

  test("is disabled with NO_COLOR", () => {
    delete process.env.FORCE_COLOR;
    process.env.NO_COLOR = "1";
    expect(colorEnabled()).toBe(false);
  });

  test("is disabled with TERM=dumb", () => {
    delete process.env.FORCE_COLOR;
    delete process.env.NO_COLOR;
    process.env.TERM = "dumb";
    expect(colorEnabled()).toBe(false);
  });
});
