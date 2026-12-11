import type { City } from "../types/City.ts";
import type { Config } from "../types/Config.ts";
import type { Prompter } from "../presentation/input.ts";
import { getDailyForecast } from "../api/weather.ts";
import { findCity } from "../storage/citiesStorage.ts";
import { describeError, renderForecastCard, showError, showWarning } from "../presentation/output.ts";
import { selectCity } from "./listCities.ts";

export interface GetForecastDeps {
  getDailyForecast?: typeof getDailyForecast;
}

export async function getForecast(
  city: City,
  config: Config,
  deps: GetForecastDeps = {},
): Promise<void> {
  const fetchForecast = deps.getDailyForecast ?? getDailyForecast;
  try {
    const forecast = await fetchForecast(city, config.unit);
    console.log(renderForecastCard(city, forecast, config.unit));
  } catch (error) {
    showError(describeError(error));
  }
}

export async function getDefaultForecast(
  config: Config,
  deps: GetForecastDeps = {},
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
  await getForecast(city, config, deps);
}

export async function getChosenForecast(
  prompter: Prompter,
  config: Config,
  deps: GetForecastDeps = {},
): Promise<void> {
  if (config.cities.length === 0) {
    showWarning("No tienes ciudades guardadas. Usa la opción 3 para agregar una.");
    return;
  }

  const city = await selectCity(prompter, config, "  Número de ciudad para el pronóstico: ");
  if (!city) {
    return;
  }

  await getForecast(city, config, deps);
}
