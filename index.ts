import { geocodeCity, getCurrentTemperature } from "./src/api.ts";
import {
  addCity,
  findCity,
  loadConfig,
  removeCity,
  setDefaultCity,
  setUnit,
} from "./src/store.ts";
import {
  askIndex,
  createPrompter,
  renderCityLabel,
  renderCityList,
  renderMenu,
  renderSettingsMenu,
  renderWeatherCard,
  unitLabel,
} from "./src/ui.ts";
import type { City, Config, Unit } from "./src/types.ts";

const prompter = createPrompter();

process.once("SIGINT", () => {
  prompter.close();
  process.exit(0);
});

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function showWeather(city: City, config: Config): Promise<void> {
  try {
    const weather = await getCurrentTemperature(city, config.unit);
    console.log(`  ${renderWeatherCard(city, weather, config.unit)}`);
  } catch (error) {
    console.log(`  ${describeError(error)}`);
  }
}

async function showDefaultWeather(config: Config): Promise<void> {
  if (!config.defaultCity) {
    console.log("  No tienes una ciudad default. Usa la opción 5 para establecerla.");
    return;
  }
  const city = findCity(config, config.defaultCity);
  if (!city) {
    console.log("  La ciudad default ya no está guardada. Usa la opción 5 para establecer otra.");
    return;
  }
  await showWeather(city, config);
}

async function showAllWeather(config: Config): Promise<void> {
  if (config.cities.length === 0) {
    console.log("  No tienes ciudades guardadas. Usa la opción 3 para agregar una.");
    return;
  }
  for (const city of config.cities) {
    await showWeather(city, config);
  }
}

async function searchAndAdd(config: Config): Promise<Config> {
  const name = (await prompter.ask("  Nombre de la ciudad: "))?.trim();
  if (!name) {
    return config;
  }

  let found: City;
  try {
    found = await geocodeCity(name);
  } catch (error) {
    console.log(`  ${describeError(error)}`);
    return config;
  }

  if (findCity(config, found.name)) {
    console.log(`  ${found.name} ya está guardada.`);
    return config;
  }

  let updated = await addCity(found);
  console.log(`  Ciudad agregada: ${renderCityLabel(found)}.`);
  if (!updated.defaultCity) {
    updated = await setDefaultCity(found.name);
    console.log(`  ${found.name} queda como ciudad default.`);
  }
  return updated;
}

async function removeSavedCity(config: Config): Promise<Config> {
  if (config.cities.length === 0) {
    console.log("  No tienes ciudades guardadas. Usa la opción 3 para agregar una.");
    return config;
  }

  console.log(renderCityList(config.cities, config.defaultCity));
  console.log("  (*) ciudad default");
  const index = await askIndex(prompter, "  Número de ciudad a eliminar: ", config.cities.length);
  const city = index === null ? undefined : config.cities[index];
  if (!city) {
    return config;
  }

  const updated = await removeCity(city.name);
  console.log(`  Ciudad eliminada: ${city.name}.`);
  return updated;
}

async function changeDefaultCity(config: Config): Promise<Config> {
  if (config.cities.length === 0) {
    console.log("  No tienes ciudades guardadas. Usa la opción 3 para agregar una.");
    return config;
  }

  console.log(renderCityList(config.cities, config.defaultCity));
  console.log("  (*) ciudad default");
  const index = await askIndex(prompter, "  Número de ciudad default: ", config.cities.length);
  const city = index === null ? undefined : config.cities[index];
  if (!city) {
    return config;
  }

  const updated = await setDefaultCity(city.name);
  console.log(`  Ciudad default: ${city.name}.`);
  return updated;
}

async function changeSettings(config: Config): Promise<Config> {
  console.log(renderSettingsMenu(config.unit));
  const answer = (
    await prompter.ask("  Nueva unidad (Enter para cancelar): ")
  )?.trim();
  if (answer === "1" || answer === "2") {
    const unit: Unit = answer === "1" ? "c" : "f";
    const updated = await setUnit(unit);
    console.log(`  Unidad establecida en ${unitLabel(unit)}.`);
    return updated;
  }
  if (answer) {
    console.log("  Opción inválida.");
  }
  return config;
}

async function main(): Promise<void> {
  let config = await loadConfig();

  while (true) {
    console.log(renderMenu(config));
    const answer = await prompter.ask("  Selecciona una opción: ");
    if (answer === null) {
      break;
    }

    const choice = answer.trim();
    switch (choice) {
      case "1":
        await showDefaultWeather(config);
        break;
      case "2":
        await showAllWeather(config);
        break;
      case "3":
        config = await searchAndAdd(config);
        break;
      case "4":
        config = await removeSavedCity(config);
        break;
      case "5":
        config = await changeDefaultCity(config);
        break;
      case "8":
        config = await changeSettings(config);
        break;
      case "9":
        prompter.close();
        return;
      default:
        if (choice !== "") {
          console.log("  Opción inválida.");
        }
    }
  }

  prompter.close();
}

await main();
