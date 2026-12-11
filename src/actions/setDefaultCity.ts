import type { Config } from "../types/Config.ts";
import type { Prompter } from "../presentation/input.ts";
import { setDefaultCity as saveDefaultCity } from "../storage/citiesStorage.ts";
import { showSuccess, showWarning } from "../presentation/output.ts";
import { selectCity } from "./listCities.ts";

export interface SetDefaultCityDeps {
  setDefaultCity?: typeof saveDefaultCity;
}

export async function setDefaultCity(
  prompter: Prompter,
  config: Config,
  deps: SetDefaultCityDeps = {},
): Promise<Config> {
  const persistDefault = deps.setDefaultCity ?? saveDefaultCity;
  if (config.cities.length === 0) {
    showWarning("No tienes ciudades guardadas. Usa la opción 3 para agregar una.");
    return config;
  }

  const city = await selectCity(prompter, config, "  Número de ciudad default: ");
  if (!city) {
    return config;
  }

  const updated = await persistDefault(city.name);
  showSuccess(`Ciudad default: ${city.name}.`);
  return updated;
}
