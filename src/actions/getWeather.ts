import type { City } from "../types/City.ts";
import type { Config, Unit } from "../types/Config.ts";
import { getCurrentTemperature } from "../api/weather.ts";
import { findCity } from "../storage/citiesStorage.ts";
import { describeError, renderWeatherCard, showError, showWarning } from "../presentation/output.ts";

export interface GetWeatherDeps {
  getCurrentTemperature?: typeof getCurrentTemperature;
}

export async function getWeather(
  city: City,
  unit: Unit,
  deps: GetWeatherDeps = {},
): Promise<void> {
  const fetchTemperature = deps.getCurrentTemperature ?? getCurrentTemperature;
  try {
    const weather = await fetchTemperature(city, unit);
    console.log(`  ${renderWeatherCard(city, weather, unit)}`);
  } catch (error) {
    showError(describeError(error));
  }
}

export async function getDefaultWeather(
  config: Config,
  deps: GetWeatherDeps = {},
): Promise<void> {
  if (!config.defaultCity) {
    showWarning("No tienes una ciudad default. Usa la opción 5 para establecerla.");
    return;
  }
  const city = findCity(config, config.defaultCity);
  if (!city) {
    showWarning("La ciudad default ya no está guardada. Usa la opción 5 para establecer otra.");
    return;
  }
  await getWeather(city, config.unit, deps);
}

export async function getAllWeather(
  config: Config,
  deps: GetWeatherDeps = {},
): Promise<void> {
  if (config.cities.length === 0) {
    showWarning("No tienes ciudades guardadas. Usa la opción 3 para agregar una.");
    return;
  }
  for (const city of config.cities) {
    await getWeather(city, config.unit, deps);
  }
}
