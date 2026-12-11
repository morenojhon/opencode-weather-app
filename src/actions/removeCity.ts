import type { Config } from "../types/Config.ts";
import type { Prompter } from "../presentation/input.ts";
import { removeCity as removeSavedCity } from "../storage/citiesStorage.ts";
import { showSuccess, showWarning } from "../presentation/output.ts";
import { selectCity } from "./listCities.ts";

export interface RemoveCityDeps {
  removeCity?: typeof removeSavedCity;
}

export async function removeCity(
  prompter: Prompter,
  config: Config,
  deps: RemoveCityDeps = {},
): Promise<Config> {
  const remove = deps.removeCity ?? removeSavedCity;
  if (config.cities.length === 0) {
    showWarning("No tienes ciudades guardadas. Usa la opción 3 para agregar una.");
    return config;
  }

  const city = await selectCity(prompter, config, "  Número de ciudad a eliminar: ");
  if (!city) {
    return config;
  }

  const updated = await remove(city.name);
  showSuccess(`Ciudad eliminada: ${city.name}.`);
  return updated;
}
