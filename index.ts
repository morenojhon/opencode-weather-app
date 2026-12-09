import { geocodeCity, getCurrentTemperature, getDailyForecast } from "./src/api.ts";
import { cyan, green, red, yellow } from "./src/colors.ts";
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
  renderForecastCard,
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

function showError(message: string): void {
  console.log(red(`  ${message}`));
}

function showWarning(message: string): void {
  console.log(yellow(`  ${message}`));
}

function showSuccess(message: string): void {
  console.log(green(`  ${message}`));
}

async function showWeather(city: City, config: Config): Promise<void> {
  try {
    const weather = await getCurrentTemperature(city, config.unit);
    console.log(`  ${renderWeatherCard(city, weather, config.unit)}`);
  } catch (error) {
    showError(describeError(error));
  }
}

async function showDefaultWeather(config: Config): Promise<void> {
  if (!config.defaultCity) {
    showWarning("No tienes una ciudad default. Usa la opción 5 para establecerla.");
    return;
  }
  const city = findCity(config, config.defaultCity);
  if (!city) {
    showWarning("La ciudad default ya no está guardada. Usa la opción 5 para establecer otra.");
    return;
  }
  await showWeather(city, config);
}

async function showAllWeather(config: Config): Promise<void> {
  if (config.cities.length === 0) {
    showWarning("No tienes ciudades guardadas. Usa la opción 3 para agregar una.");
    return;
  }
  for (const city of config.cities) {
    await showWeather(city, config);
  }
}

async function showForecast(city: City, config: Config): Promise<void> {
  try {
    const forecast = await getDailyForecast(city, config.unit);
    console.log(renderForecastCard(city, forecast, config.unit));
  } catch (error) {
    showError(describeError(error));
  }
}

async function showDefaultForecast(config: Config): Promise<void> {
  if (!config.defaultCity) {
    showWarning("No tienes una ciudad default. Usa la opción 5 para establecerla.");
    return;
  }
  const city = findCity(config, config.defaultCity);
  if (!city) {
    showWarning("La ciudad default ya no está guardada. Usa la opción 5 para establecer otra.");
    return;
  }
  await showForecast(city, config);
}

async function showChosenForecast(config: Config): Promise<void> {
  if (config.cities.length === 0) {
    showWarning("No tienes ciudades guardadas. Usa la opción 3 para agregar una.");
    return;
  }

  console.log(renderCityList(config.cities, config.defaultCity));
  console.log("  (*) ciudad default");
  const index = await askIndex(prompter, "  Número de ciudad para el pronóstico: ", config.cities.length);
  const city = index === null ? undefined : config.cities[index];
  if (!city) {
    return;
  }

  await showForecast(city, config);
}

async function searchAndAdd(config: Config): Promise<Config> {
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

  let updated = await addCity(found);
  showSuccess(`Ciudad agregada: ${renderCityLabel(found)}.`);
  if (!updated.defaultCity) {
    updated = await setDefaultCity(found.name);
    showSuccess(`${found.name} queda como ciudad default.`);
  }
  return updated;
}

async function removeSavedCity(config: Config): Promise<Config> {
  if (config.cities.length === 0) {
    showWarning("No tienes ciudades guardadas. Usa la opción 3 para agregar una.");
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
  showSuccess(`Ciudad eliminada: ${city.name}.`);
  return updated;
}

async function changeDefaultCity(config: Config): Promise<Config> {
  if (config.cities.length === 0) {
    showWarning("No tienes ciudades guardadas. Usa la opción 3 para agregar una.");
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
  showSuccess(`Ciudad default: ${city.name}.`);
  return updated;
}

async function changeSettings(config: Config): Promise<Config> {
  console.log(renderSettingsMenu(config.unit));
  const answer = (
    await prompter.ask(cyan("  Nueva unidad (Enter para cancelar): "))
  )?.trim();
  if (answer === "1" || answer === "2") {
    const unit: Unit = answer === "1" ? "c" : "f";
    const updated = await setUnit(unit);
    showSuccess(`Unidad establecida en ${unitLabel(unit)}.`);
    return updated;
  }
  if (answer) {
    showError("Opción inválida.");
  }
  return config;
}

async function main(): Promise<void> {
  let config = await loadConfig();

  while (true) {
    console.log(renderMenu(config));
    const answer = await prompter.ask(cyan("  Selecciona una opción: "));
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
      case "6":
        await showDefaultForecast(config);
        break;
      case "7":
        await showChosenForecast(config);
        break;
      case "8":
        config = await changeSettings(config);
        break;
      case "9":
        prompter.close();
        return;
      default:
        if (choice !== "") {
          showError("Opción inválida.");
        }
    }
  }

  prompter.close();
}

await main();
