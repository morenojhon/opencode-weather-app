import type { City } from "../types/City.ts";
import type { Config } from "../types/Config.ts";
import { sameName } from "../utils/strings.ts";
import { DEFAULT_CONFIG_PATH, loadConfig, saveConfig } from "./configFile.ts";

export function findCity(config: Config, name: string): City | undefined {
  return config.cities.find((city) => sameName(city.name, name));
}

export async function addCity(city: City, path: string = DEFAULT_CONFIG_PATH): Promise<Config> {
  const config = await loadConfig(path);
  const alreadySaved = config.cities.some((saved) => sameName(saved.name, city.name));
  config.cities = alreadySaved
    ? config.cities.map((saved) => (sameName(saved.name, city.name) ? city : saved))
    : [...config.cities, city];
  await saveConfig(config, path);
  return config;
}

export async function removeCity(name: string, path: string = DEFAULT_CONFIG_PATH): Promise<Config> {
  const config = await loadConfig(path);
  config.cities = config.cities.filter((city) => !sameName(city.name, name));
  if (config.defaultCity && sameName(config.defaultCity, name)) {
    config.defaultCity = null;
  }
  await saveConfig(config, path);
  return config;
}

export async function setDefaultCity(name: string, path: string = DEFAULT_CONFIG_PATH): Promise<Config> {
  const config = await loadConfig(path);
  const city = findCity(config, name);
  if (!city) {
    throw new Error(`La ciudad "${name}" no está guardada.`);
  }
  config.defaultCity = city.name;
  await saveConfig(config, path);
  return config;
}
