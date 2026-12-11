import { describe, expect, test } from "bun:test";
import {
  formatDayMonth,
  formatTemperature,
  formatWeekday,
  unitLabel,
} from "../../src/utils/format.ts";

describe("unitLabel", () => {
  test("labels Celsius and Fahrenheit", () => {
    expect(unitLabel("c")).toBe("°C");
    expect(unitLabel("f")).toBe("°F");
  });
});

describe("formatTemperature", () => {
  test("always shows one decimal with the unit", () => {
    expect(formatTemperature(12.34, "c")).toBe("12.3 °C");
    expect(formatTemperature(12.36, "f")).toBe("12.4 °F");
    expect(formatTemperature(12, "c")).toBe("12.0 °C");
  });

  test("keeps negative values and zero", () => {
    expect(formatTemperature(-3.16, "c")).toBe("-3.2 °C");
    expect(formatTemperature(0, "f")).toBe("0.0 °F");
  });
});

describe("formatWeekday", () => {
  test("renders Spanish short weekdays in UTC", () => {
    expect(formatWeekday(new Date("2026-12-09T00:00:00Z"))).toBe("mié");
    expect(formatWeekday(new Date("2026-12-10T00:00:00Z"))).toBe("jue");
    expect(formatWeekday(new Date("2026-01-01T00:00:00Z"))).toBe("jue");
  });
});

describe("formatDayMonth", () => {
  test("renders the Spanish day and short month in UTC", () => {
    expect(formatDayMonth(new Date("2026-12-09T00:00:00Z"))).toBe("09 dic");
    expect(formatDayMonth(new Date("2026-01-01T00:00:00Z"))).toBe("01 ene");
  });
});
