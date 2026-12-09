import type { City } from "../types/City.ts";
import type { Config } from "../types/Config.ts";
import type { Prompter } from "../presentation/input.ts";
import { geocodeCity } from "../api/geocoding.ts";
import { addCity as saveCity, findCity, setDefaultCity as saveDefaultCity } from "../storage/citiesStorage.ts";
import { cyan } from "../utils/colors.ts";
import {
  describeError,
  renderCityLabel,
  showError,
  showSuccess,
  showWarning,
} from "../presentation/output.ts";

export async function addCity(prompter: Prompter, config: Config): Promise<Config> {
  const name = (await prompter.ask(cyan("  Nombre de la ciudad: ")))?.trim();
  if (!name) {
    return config;
  }

  let found: City;
  try {
    found = await geocodeCity(name);
  } catch (error) {
    showError(describeError(error));
    return config;
  }

  if (findCity(config, found.name)) {
    showWarning(`${found.name} ya está guardada.`);
    return config;
  }

  let updated = await saveCity(found);
  showSuccess(`Ciudad agregada: ${renderCityLabel(found)}.`);
  if (!updated.defaultCity) {
    updated = await saveDefaultCity(found.name);
    showSuccess(`${found.name} queda como ciudad default.`);
  }
  return updated;
}
