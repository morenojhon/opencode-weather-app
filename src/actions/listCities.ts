import type { City } from "../types/City.ts";
import type { Config } from "../types/Config.ts";
import type { Prompter } from "../presentation/input.ts";
import { askIndex } from "../presentation/input.ts";
import { renderCityList } from "../presentation/output.ts";

export function listCities(config: Config): void {
  console.log(renderCityList(config.cities, config.defaultCity));
  console.log("  (*) ciudad default");
}

export async function selectCity(
  prompter: Prompter,
  config: Config,
  message: string,
): Promise<City | undefined> {
  listCities(config);
  const index = await askIndex(prompter, message, config.cities.length);
  return index === null ? undefined : config.cities[index];
}
