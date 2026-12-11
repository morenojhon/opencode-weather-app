import type { City } from "../../src/types/City.ts";
import type { Config } from "../../src/types/Config.ts";
import type { DailyForecast } from "../../src/types/Weather.ts";

export const ottawa: City = {
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
};

export const madrid: City = { name: "Madrid", latitude: 40.4168, longitude: -3.7038 };

export const sampleForecast: DailyForecast[] = [
  { date: "2026-12-09", max: 12.5, min: 4.5 },
  { date: "2026-12-10", max: 10.1, min: 3.2 },
  { date: "2026-12-11", max: 8.4, min: 1.8 },
];

export function emptyConfig(): Config {
  return { unit: "c", defaultCity: null, cities: [] };
}

export function configWith(overrides: Partial<Config> = {}): Config {
  return { ...emptyConfig(), ...overrides };
}
