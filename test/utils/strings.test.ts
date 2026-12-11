import { describe, expect, test } from "bun:test";
import { sameName } from "../../src/utils/strings.ts";

describe("sameName", () => {
  test("matches ignoring case and surrounding spaces", () => {
    expect(sameName("Ottawa", "ottawa")).toBe(true);
    expect(sameName("  OTTAWA  ", "Ottawa")).toBe(true);
  });

  test("is false for different names", () => {
    expect(sameName("Ottawa", "Madrid")).toBe(false);
    expect(sameName("Ottawa", "Ottawas")).toBe(false);
  });

  test("is false when the right side is missing or blank", () => {
    expect(sameName("Ottawa", null)).toBe(false);
    expect(sameName("Ottawa", undefined)).toBe(false);
    expect(sameName("Ottawa", "")).toBe(false);
    expect(sameName("Ottawa", "   ")).toBe(false);
  });

  test("does not normalize accents", () => {
    expect(sameName("Bogotá", "Bogota")).toBe(false);
  });
});
