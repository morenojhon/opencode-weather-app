import type { City } from "../types/City.ts";
import type { Unit } from "../types/Config.ts";
import type { DailyForecast, Weather } from "../types/Weather.ts";
import { green, red, yellow } from "../utils/colors.ts";
import { formatDayMonth, formatTemperature, formatWeekday } from "../utils/format.ts";
import { sameName } from "../utils/strings.ts";

export function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function showError(message: string): void {
  console.log(red(`  ${message}`));
}

export function showWarning(message: string): void {
  console.log(yellow(`  ${message}`));
}

export function showSuccess(message: string): void {
  console.log(green(`  ${message}`));
}

export function renderCityLabel(city: City): string {
  return city.country ? `${city.name} (${city.country})` : city.name;
}

export function renderCityList(cities: City[], defaultCity: string | null): string {
  return cities
    .map((city, index) => {
      const marker = sameName(city.name, defaultCity) ? " *" : "";
      return `  ${index + 1}. ${city.name}${marker}`;
    })
    .join("\n");
}

export function renderWeatherCard(city: City, weather: Weather, unit: Unit): string {
  return `${renderCityLabel(city)}: ${yellow(formatTemperature(weather.temperature, unit))}`;
}

export function renderForecastCard(city: City, forecast: DailyForecast[], unit: Unit): string {
  const lines = [`  ${renderCityLabel(city)}: Pronóstico 7 días`];
  forecast.forEach((day, index) => {
    const date = new Date(`${day.date}T00:00:00Z`);
    const label = index === 0 ? "hoy" : formatWeekday(date);
    const dayMonth = formatDayMonth(date);
    lines.push(
      `  ${label.padEnd(5)}${dayMonth.padEnd(9)}máx ${yellow(formatTemperature(day.max, unit))}   mín ${yellow(formatTemperature(day.min, unit))}`,
    );
  });
  return lines.join("\n");
}
