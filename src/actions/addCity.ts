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

export interface AddCityDeps {
  geocodeCity?: typeof geocodeCity;
  saveCity?: typeof saveCity;
  saveDefaultCity?: typeof saveDefaultCity;
}

export async function addCity(
  prompter: Prompter,
  config: Config,
  deps: AddCityDeps = {},
): Promise<Config> {
  const geocode = deps.geocodeCity ?? geocodeCity;
  const persist = deps.saveCity ?? saveCity;
  const persistDefault = deps.saveDefaultCity ?? saveDefaultCity;

  const name = (await prompter.ask(cyan("  Nombre de la ciudad: ")))?.trim();
  if (!name) {
    return config;
  }

  let found: City;
  try {
    found = await geocode(name);
  } catch (error) {
    showError(describeError(error));
    return config;
  }

  if (findCity(config, found.name)) {
    showWarning(`${found.name} ya está guardada.`);
    return config;
  }

  let updated = await persist(found);
  showSuccess(`Ciudad agregada: ${renderCityLabel(found)}.`);
  if (!updated.defaultCity) {
    updated = await persistDefault(found.name);
    showSuccess(`${found.name} queda como ciudad default.`);
  }
  return updated;
}
