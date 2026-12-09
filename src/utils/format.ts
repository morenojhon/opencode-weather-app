import type { Unit } from "../types/Config.ts";

const WEEKDAY_FORMATTER = new Intl.DateTimeFormat("es", {
  weekday: "short",
  timeZone: "UTC",
});
const DAY_MONTH_FORMATTER = new Intl.DateTimeFormat("es", {
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
});

export function unitLabel(unit: Unit): string {
  return unit === "c" ? "°C" : "°F";
}

export function formatTemperature(temperature: number, unit: Unit): string {
  return `${temperature.toFixed(1)} ${unitLabel(unit)}`;
}

export function formatWeekday(date: Date): string {
  return WEEKDAY_FORMATTER.format(date);
}

export function formatDayMonth(date: Date): string {
  return DAY_MONTH_FORMATTER.format(date);
}
