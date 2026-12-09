import { addCity } from "./actions/addCity.ts";
import { getDefaultForecast, getChosenForecast } from "./actions/getForecast.ts";
import { getAllWeather, getDefaultWeather } from "./actions/getWeather.ts";
import { removeCity } from "./actions/removeCity.ts";
import { setDefaultCity } from "./actions/setDefaultCity.ts";
import { setUnit } from "./actions/setUnit.ts";
import { createPrompter } from "./presentation/input.ts";
import { parseMenuOption, renderMenu } from "./presentation/menu.ts";
import { showError } from "./presentation/output.ts";
import { loadConfig } from "./storage/configFile.ts";
import { cyan } from "./utils/colors.ts";

const prompter = createPrompter();

process.once("SIGINT", () => {
  prompter.close();
  process.exit(0);
});

async function main(): Promise<void> {
  let config = await loadConfig();

  while (true) {
    console.log(renderMenu(config));
    const answer = await prompter.ask(cyan("  Selecciona una opción: "));
    if (answer === null) {
      break;
    }

    const choice = answer.trim();
    const option = parseMenuOption(choice);
    if (!option) {
      if (choice !== "") {
        showError("Opción inválida.");
      }
      continue;
    }

    switch (option) {
      case "1":
        await getDefaultWeather(config);
        break;
      case "2":
        await getAllWeather(config);
        break;
      case "3":
        config = await addCity(prompter, config);
        break;
      case "4":
        config = await removeCity(prompter, config);
        break;
      case "5":
        config = await setDefaultCity(prompter, config);
        break;
      case "6":
        await getDefaultForecast(config);
        break;
      case "7":
        await getChosenForecast(prompter, config);
        break;
      case "8":
        config = await setUnit(prompter, config);
        break;
      case "9":
        prompter.close();
        return;
    }
  }

  prompter.close();
}

await main();
